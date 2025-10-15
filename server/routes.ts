import type { Express } from "express";
import { createServer, type Server } from "http";
import { marketReportRequestSchema } from "@shared/schema";
import { storage } from "./storage";

// Helper function for exponential backoff retry that returns attempts count
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<{ result: T; attempts: number }> {
  let lastError: Error | undefined;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const result = await fn();
      return { result, attempts: attempt + 1 };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      
      if (attempt < maxRetries - 1) {
        const delay = baseDelay * Math.pow(2, attempt);
        console.log(`Retry attempt ${attempt + 1} failed, waiting ${delay}ms before retry...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  throw lastError || new Error("Max retries exceeded");
}

// Helper function to call webhook with automatic retry
async function callWebhookWithRetry(
  webhookUrl: string,
  payload: any,
  submissionId: string,
  retryAttempt: number = 0
): Promise<{ response: Response; attempts: number }> {
  // Log webhook request details
  console.log("=== WEBHOOK REQUEST DEBUG ===");
  console.log("Submission ID:", submissionId);
  console.log("Webhook URL:", webhookUrl);
  console.log("Payload:", JSON.stringify(payload, null, 2));
  console.log("Retry Attempt:", retryAttempt);
  
  const { result, attempts } = await retryWithBackoff(async () => {
    // Prepare headers
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    // Priority 1: Use session cookie if configured (for OAuth-protected instances)
    const sessionCookie = process.env.N8N_WEBHOOK_COOKIE;
    
    if (sessionCookie) {
      headers["Cookie"] = `AWSELBAuthSessionCookie-0=${sessionCookie}`;
      console.log("Auth Method: Cookie (Session)");
    } else {
      // Priority 2: Use Basic Auth if credentials are configured
      const username = process.env.N8N_WEBHOOK_USERNAME;
      const password = process.env.N8N_WEBHOOK_PASSWORD;
      
      if (username && password) {
        const credentials = Buffer.from(`${username}:${password}`).toString('base64');
        headers["Authorization"] = `Basic ${credentials}`;
        console.log("Auth Method: Basic Auth");
      } else {
        console.log("Auth Method: None");
      }
    }

    const requestTime = Date.now();
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(payload)
    });
    const responseTime = Date.now() - requestTime;

    // Log response details
    console.log("=== WEBHOOK RESPONSE DEBUG ===");
    console.log("Response Status:", response.status, response.statusText);
    console.log("Response Time:", responseTime, "ms");
    console.log("Response Headers:", JSON.stringify(Object.fromEntries(response.headers.entries()), null, 2));

    if (!response.ok) {
      const errorText = await response.text();
      console.log("Error Response Body:", errorText);
      throw new Error(`Webhook returned ${response.status}`);
    }

    // Clone response to read body without consuming it
    const clonedResponse = response.clone();
    const contentType = response.headers.get("content-type");
    
    if (contentType?.includes("application/json")) {
      try {
        const jsonBody = await clonedResponse.json();
        console.log("Response Body (JSON):", JSON.stringify(jsonBody, null, 2));
      } catch (e) {
        console.log("Failed to parse JSON response");
      }
    } else {
      const textBody = await clonedResponse.text();
      console.log("Response Body (Text):", textBody.substring(0, 500));
    }
    console.log("=============================\n");

    return response;
  }, 3, 1000);
  
  return { response: result, attempts };
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Market Report Request Endpoint
  app.post("/api/market-report", async (req, res) => {
    const startTime = Date.now();
    let submissionId: string | undefined;
    
    try {
      // Validate request body
      const validationResult = marketReportRequestSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid request data",
          errors: validationResult.error.errors
        });
      }

      const data = validationResult.data;
      
      // Create submission record in database
      const submission = await storage.createSubmission({
        country: data.country,
        services: data.services,
        email: data.email,
        status: "pending",
        retryCount: "0"
      });
      
      submissionId = submission.id;
      
      // Get n8n webhook URL from environment
      const webhookUrl = process.env.N8N_WEBHOOK_REPLACED_URL;
      
      if (!webhookUrl) {
        console.error("N8N_WEBHOOK_REPLACED_URL is not configured");
        await storage.updateSubmission(submissionId, {
          status: "failed",
          errorMessage: "Webhook endpoint not configured",
          retryCount: "0" // Explicitly set to "0" for initial submission
        });
        return res.status(500).json({
          success: false,
          message: "Webhook endpoint not configured"
        });
      }

      // Update status to processing
      await storage.updateSubmission(submissionId, { status: "processing" });

      // Forward request to n8n webhook with automatic retry
      let response: Response;
      let attempts = 0;
      
      try {
        const result = await callWebhookWithRetry(
          webhookUrl,
          {
            country: data.country,
            services: data.services,
            email: data.email
          },
          submissionId,
          0
        );
        
        response = result.response;
        attempts = result.attempts;
      } catch (webhookError) {
        const responseTime = Date.now() - startTime;
        const errorMessage = webhookError instanceof Error ? webhookError.message : "Webhook call failed";
        
        // For initial submissions, retryCount stays at "0" even if automatic retries were attempted
        // Automatic retries are transparent background behavior
        await storage.updateSubmission(submissionId!, {
          status: "failed",
          errorMessage,
          responseTime: responseTime.toString(),
          retryCount: "0" // Explicitly preserve "0" for initial submissions
        });
        
        throw new Error(errorMessage);
      }

      const responseTime = Date.now() - startTime;

      // Parse webhook response, handling both JSON and non-JSON responses
      let webhookResponse: any = {};
      const contentType = response.headers.get("content-type");
      
      if (contentType?.includes("application/json")) {
        try {
          webhookResponse = await response.json();
        } catch (jsonError) {
          console.error("Failed to parse webhook JSON response:", jsonError);
          // Continue with empty response object
        }
      } else {
        // Handle non-JSON success responses (webhook might return plain text or HTML)
        const textResponse = await response.text();
        console.log("Webhook non-JSON success response:", textResponse.substring(0, 200));
        webhookResponse = { rawResponse: textResponse };
      }

      // Update submission with success
      // For initial submissions, retryCount stays at "0" since automatic retries are transparent
      await storage.updateSubmission(submissionId!, {
        status: "completed",
        webhookResponse,
        responseTime: responseTime.toString(),
        reportUrl: webhookResponse.reportUrl || webhookResponse.url,
        retryCount: "0" // Explicitly preserve "0" for initial submissions
      });

      return res.json({
        success: true,
        message: "Market report request submitted successfully",
        submissionId: submissionId,
        data: webhookResponse
      });

    } catch (error) {
      console.error("Error forwarding to webhook:", error);
      
      // Update submission with error if we have an ID and it hasn't been updated already
      if (submissionId) {
        const currentSubmission = await storage.getSubmission(submissionId);
        
        // Only update if status is still processing (not already set to failed by inner catch)
        if (currentSubmission?.status === "processing") {
          const responseTime = Date.now() - startTime;
          await storage.updateSubmission(submissionId, {
            status: "failed",
            errorMessage: error instanceof Error ? error.message : "Unknown error",
            responseTime: responseTime.toString(),
            retryCount: "0" // Initial submission, no retries yet
          });
        }
      }
      
      return res.status(500).json({
        success: false,
        message: "Failed to submit market report request"
      });
    }
  });

  // Get submission history
  app.get("/api/submissions", async (req, res) => {
    try {
      const email = req.query.email as string | undefined;
      
      if (email) {
        const submissions = await storage.getSubmissionsByEmail(email);
        return res.json(submissions);
      }
      
      const submissions = await storage.getAllSubmissions();
      return res.json(submissions);
    } catch (error) {
      console.error("Error fetching submissions:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch submissions"
      });
    }
  });

  // Get single submission
  app.get("/api/submissions/:id", async (req, res) => {
    try {
      const submission = await storage.getSubmission(req.params.id);
      
      if (!submission) {
        return res.status(404).json({
          success: false,
          message: "Submission not found"
        });
      }
      
      return res.json(submission);
    } catch (error) {
      console.error("Error fetching submission:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch submission"
      });
    }
  });

  // Retry failed submission
  app.post("/api/submissions/:id/retry", async (req, res) => {
    const startTime = Date.now();
    
    try {
      const submission = await storage.getSubmission(req.params.id);
      
      if (!submission) {
        return res.status(404).json({
          success: false,
          message: "Submission not found"
        });
      }

      // Increment retry count (manual retry counter)
      const currentRetryCount = parseInt(submission.retryCount || "0");
      const newRetryCount = currentRetryCount + 1;

      // Update submission status to processing and increment retry count
      await storage.updateSubmission(req.params.id, {
        status: "processing"
      });

      // Get n8n webhook URL
      const webhookUrl = process.env.N8N_WEBHOOK_REPLACED_URL;
      
      if (!webhookUrl) {
        await storage.updateSubmission(req.params.id, {
          status: "failed",
          errorMessage: "Webhook endpoint not configured",
          retryCount: newRetryCount.toString() // Persist the incremented retry count
        });
        return res.status(500).json({
          success: false,
          message: "Webhook endpoint not configured"
        });
      }

      // Forward to webhook with automatic retry
      let webhookResponse: Response;
      let attempts = 0;
      
      try {
        const result = await callWebhookWithRetry(
          webhookUrl,
          {
            country: submission.country,
            services: submission.services,
            email: submission.email
          },
          req.params.id,
          newRetryCount
        );
        
        webhookResponse = result.response;
        attempts = result.attempts;
      } catch (webhookError) {
        const responseTime = Date.now() - startTime;
        const errorMessage = webhookError instanceof Error ? webhookError.message : "Webhook call failed";
        
        // On failure, increment the retry count to reflect this manual retry attempt
        await storage.updateSubmission(req.params.id, {
          status: "failed",
          errorMessage,
          responseTime: responseTime.toString(),
          retryCount: newRetryCount.toString() // Store the new retry count
        });
        
        return res.status(500).json({
          success: false,
          message: errorMessage
        });
      }

      const responseTime = Date.now() - startTime;

      // Parse webhook response
      let webhookData: any = {};
      const contentType = webhookResponse.headers.get("content-type");
      
      if (contentType?.includes("application/json")) {
        try {
          webhookData = await webhookResponse.json();
        } catch {
          // Continue with empty response
        }
      } else {
        const textResponse = await webhookResponse.text();
        webhookData = { rawResponse: textResponse };
      }

      // Update submission with success
      // Store the retry count - newRetryCount represents how many manual retries were done
      await storage.updateSubmission(req.params.id, {
        status: "completed",
        webhookResponse: webhookData,
        responseTime: responseTime.toString(),
        reportUrl: webhookData.reportUrl || webhookData.url,
        retryCount: newRetryCount.toString() // Store manual retry count
      });

      return res.json({
        success: true,
        message: "Submission retried successfully",
        submissionId: req.params.id,
        data: webhookData
      });
      
    } catch (error) {
      console.error("Error retrying submission:", error);
      const responseTime = Date.now() - startTime;
      
      // Get the retry count - need to re-fetch submission to get current state
      const submission = await storage.getSubmission(req.params.id);
      const currentRetryCount = parseInt(submission?.retryCount || "0");
      const newRetryCount = currentRetryCount + 1;
      
      await storage.updateSubmission(req.params.id, {
        status: "failed",
        errorMessage: error instanceof Error ? error.message : "Unknown error",
        responseTime: responseTime.toString(),
        retryCount: newRetryCount.toString() // Persist the incremented retry count
      });
      
      return res.status(500).json({
        success: false,
        message: "Failed to retry submission"
      });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
