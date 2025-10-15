import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Submission } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download, RefreshCw, Clock, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface SubmissionHistoryProps {
  email?: string;
}

export function SubmissionHistory({ email }: SubmissionHistoryProps) {
  const { data: submissions, isLoading } = useQuery<Submission[]>({
    queryKey: email ? ["/api/submissions", email] : ["/api/submissions"],
    queryFn: async () => {
      if (!email) return [];
      
      const response = await fetch(`/api/submissions?email=${encodeURIComponent(email)}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch submissions: ${response.statusText}`);
      }
      return response.json();
    },
    enabled: !!email
  });

  const retryMutation = useMutation({
    mutationFn: async (submissionId: string) => {
      return await apiRequest("POST", `/api/submissions/${submissionId}/retry`, {});
    },
    onSuccess: () => {
      // Invalidate all submission queries to refresh the list
      queryClient.invalidateQueries({ queryKey: ["/api/submissions"] });
    },
    onError: (error) => {
      console.error("Retry failed:", error);
    }
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return (
          <Badge className="bg-chart-2/10 text-chart-2 border-chart-2/20" data-testid={`badge-status-completed`}>
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Completed
          </Badge>
        );
      case "processing":
        return (
          <Badge className="bg-primary/10 text-primary border-primary/20" data-testid={`badge-status-processing`}>
            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
            Processing
          </Badge>
        );
      case "failed":
        return (
          <Badge className="bg-destructive/10 text-destructive border-destructive/20" data-testid={`badge-status-failed`}>
            <XCircle className="h-3 w-3 mr-1" />
            Failed
          </Badge>
        );
      default:
        return (
          <Badge className="bg-muted text-muted-foreground" data-testid={`badge-status-pending`}>
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        );
    }
  };

  if (!email) {
    return (
      <Card data-testid="card-history-empty">
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            Enter your email address to view your submission history
          </p>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card data-testid="card-history-loading">
        <CardContent className="pt-6">
          <div className="flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <span className="ml-2 text-muted-foreground">Loading history...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!submissions || submissions.length === 0) {
    return (
      <Card data-testid="card-history-no-submissions">
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            No previous submissions found for this email
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="card-submission-history">
      <CardHeader>
        <CardTitle className="text-xl" data-testid="heading-submission-history">Recent Submissions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {submissions.map((submission) => (
            <div
              key={submission.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg border border-border hover-elevate"
              data-testid={`submission-item-${submission.id}`}
            >
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium" data-testid={`text-country-${submission.id}`}>
                    {submission.country}
                  </span>
                  {getStatusBadge(submission.status)}
                </div>
                <p className="text-sm text-muted-foreground" data-testid={`text-services-${submission.id}`}>
                  {Array.isArray(submission.services) 
                    ? submission.services.join(", ") 
                    : String(submission.services)}
                </p>
                <p className="text-xs text-muted-foreground" data-testid={`text-timestamp-${submission.id}`}>
                  {formatDistanceToNow(new Date(submission.createdAt), { addSuffix: true })}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {submission.status === "completed" && submission.reportUrl && (
                  <Button
                    size="sm"
                    variant="outline"
                    asChild
                    data-testid={`button-download-${submission.id}`}
                  >
                    <a href={submission.reportUrl} target="_blank" rel="noopener noreferrer">
                      <Download className="h-4 w-4 mr-1" />
                      Download
                    </a>
                  </Button>
                )}
                {submission.status === "failed" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => retryMutation.mutate(submission.id)}
                    disabled={retryMutation.isPending}
                    data-testid={`button-retry-${submission.id}`}
                  >
                    <RefreshCw className={`h-4 w-4 mr-1 ${retryMutation.isPending ? "animate-spin" : ""}`} />
                    Retry
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
