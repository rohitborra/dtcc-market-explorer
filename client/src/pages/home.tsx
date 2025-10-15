import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { marketReportRequestSchema, type MarketReportRequest, countries, dtccServices } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/theme-toggle";
import { SubmissionHistory } from "@/components/submission-history";
import { Globe, TrendingUp, CheckCircle2, Loader2, BarChart3, Building2, Shield } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function Home() {
  const [submissionState, setSubmissionState] = useState<"idle" | "success" | "error">("idle");
  const [userEmail, setUserEmail] = useState<string>("");

  const form = useForm<MarketReportRequest>({
    resolver: zodResolver(marketReportRequestSchema),
    defaultValues: {
      country: "",
      services: [],
      email: ""
    }
  });

  // Track the email for history display
  useEffect(() => {
    const email = form.watch("email");
    if (email) {
      setUserEmail(email);
    }
  }, [form.watch("email")]);

  const mutation = useMutation({
    mutationFn: async (data: MarketReportRequest) => {
      return await apiRequest("POST", "/api/market-report", data);
    },
    onSuccess: () => {
      setSubmissionState("success");
      queryClient.invalidateQueries({ queryKey: ["/api/submissions"] });
      form.reset();
      setTimeout(() => setSubmissionState("idle"), 5000);
    },
    onError: () => {
      setSubmissionState("error");
      setTimeout(() => setSubmissionState("idle"), 5000);
    }
  });

  const onSubmit = (data: MarketReportRequest) => {
    mutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
                <Globe className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-foreground" data-testid="heading-app-title">DTCC Market Explorer</h1>
                <p className="text-xs text-muted-foreground hidden sm:block" data-testid="text-app-subtitle">Global Financial Intelligence</p>
              </div>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary via-primary/90 to-primary/70 py-20 md:py-32">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS1vcGFjaXR5PSIwLjEiIHN0cm9rZS13aWR0aD0iMSIvPjwvcGF0dGVybj48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNncmlkKSIvPjwvc3ZnPg==')] opacity-20"></div>
        <div className="container relative mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-4xl font-bold tracking-tight text-white sm:text-5xl md:text-6xl mb-6" data-testid="heading-hero">
              Discover Global Market Opportunities
            </h2>
            <p className="text-lg sm:text-xl text-white/90 max-w-2xl mx-auto leading-relaxed" data-testid="text-hero-description">
              Get comprehensive intelligence reports on financial markets, clearing houses, and regulatory frameworks powered by AI-driven insights.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl">
            {/* Success/Error Alerts */}
            {submissionState === "success" && (
              <Alert className="mb-8 border-chart-2 bg-chart-2/10" data-testid="alert-success">
                <CheckCircle2 className="h-5 w-5 text-chart-2" />
                <AlertDescription className="text-chart-2 font-medium">
                  Request submitted successfully! Your market intelligence report is being generated and will be sent to your email shortly.
                </AlertDescription>
              </Alert>
            )}

            {submissionState === "error" && (
              <Alert className="mb-8 border-destructive bg-destructive/10" data-testid="alert-error">
                <AlertDescription className="text-destructive font-medium">
                  Failed to submit request. Please try again or contact support.
                </AlertDescription>
              </Alert>
            )}

            {/* Form Card */}
            <Card className="shadow-xl" data-testid="card-form">
              <CardHeader className="space-y-1 pb-6">
                <CardTitle className="text-2xl md:text-3xl font-bold" data-testid="heading-form-title">Request Market Report</CardTitle>
                <CardDescription className="text-base" data-testid="text-form-description">
                  Select your target market and services to receive a comprehensive analysis report
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                    {/* Country/Region Selection */}
                    <FormField
                      control={form.control}
                      name="country"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-base font-semibold">Country / Region</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger className="h-12 text-base" data-testid="select-country">
                                <SelectValue placeholder="Select a country or region" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {countries.map((country) => (
                                <SelectItem 
                                  key={country.value} 
                                  value={country.value}
                                  data-testid={`option-country-${country.value}`}
                                >
                                  {country.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Services Selection */}
                    <FormField
                      control={form.control}
                      name="services"
                      render={() => (
                        <FormItem>
                          <FormLabel className="text-base font-semibold">DTCC Service Lines</FormLabel>
                          <p className="text-sm text-muted-foreground mb-4">
                            Select all services you want to explore in the target market
                          </p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {dtccServices.map((service) => (
                              <FormField
                                key={service}
                                control={form.control}
                                name="services"
                                render={({ field }) => (
                                  <FormItem className="flex items-start space-x-3 space-y-0">
                                    <FormControl>
                                      <Checkbox
                                        checked={field.value?.includes(service)}
                                        onCheckedChange={(checked) => {
                                          return checked
                                            ? field.onChange([...field.value, service])
                                            : field.onChange(
                                                field.value?.filter((value) => value !== service)
                                              );
                                        }}
                                        data-testid={`checkbox-service-${service.toLowerCase().replace(/\s+|&/g, "-").replace(/--+/g, "-")}`}
                                      />
                                    </FormControl>
                                    <FormLabel className="font-normal text-sm leading-tight cursor-pointer">
                                      {service}
                                    </FormLabel>
                                  </FormItem>
                                )}
                              />
                            ))}
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Email (Optional) */}
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-base font-semibold">Email Address (Optional)</FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              placeholder="your.email@company.com"
                              className="h-12 text-base"
                              data-testid="input-email"
                              {...field}
                            />
                          </FormControl>
                          <p className="text-sm text-muted-foreground">
                            Receive the report link directly in your inbox
                          </p>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Submit Button */}
                    <Button
                      type="submit"
                      size="lg"
                      className="w-full h-12 text-base font-semibold"
                      disabled={mutation.isPending}
                      data-testid="button-submit"
                    >
                      {mutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                          Generating Report...
                        </>
                      ) : (
                        <>
                          <TrendingUp className="mr-2 h-5 w-5" />
                          Generate Market Report
                        </>
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>

            {/* Submission History */}
            <div className="mt-12">
              <SubmissionHistory email={userEmail} />
            </div>

            {/* Features Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16">
              <Card className="hover-elevate" data-testid="card-feature-intelligence">
                <CardHeader className="space-y-1">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 mb-3">
                    <BarChart3 className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle className="text-lg" data-testid="heading-feature-intelligence">Market Intelligence</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-feature-intelligence">
                    Comprehensive data from BIS, IOSCO, World Bank, and local regulators
                  </p>
                </CardContent>
              </Card>

              <Card className="hover-elevate" data-testid="card-feature-regulatory">
                <CardHeader className="space-y-1">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 mb-3">
                    <Building2 className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle className="text-lg" data-testid="heading-feature-regulatory">Regulatory Insights</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-feature-regulatory">
                    Detailed analysis of local clearing houses and regulatory frameworks
                  </p>
                </CardContent>
              </Card>

              <Card className="hover-elevate" data-testid="card-feature-ai">
                <CardHeader className="space-y-1">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 mb-3">
                    <Shield className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle className="text-lg" data-testid="heading-feature-ai">AI-Powered Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-feature-ai">
                    GPT-powered synthesis of insights tailored to DTCC service lines
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12 mt-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center text-sm text-muted-foreground">
            <p data-testid="text-footer-copyright">© 2025 DTCC Market Explorer. Enterprise-grade data security.</p>
            <p className="mt-2" data-testid="text-footer-powered">Powered by n8n orchestration & GPT-5 intelligence</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
