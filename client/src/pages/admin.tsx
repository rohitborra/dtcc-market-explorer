import { useQuery } from "@tanstack/react-query";
import type { Submission } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { Globe, TrendingUp, CheckCircle2, XCircle, Clock, BarChart3, Activity } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Link } from "wouter";

export default function Admin() {
  const { data: submissions, isLoading } = useQuery<Submission[]>({
    queryKey: ["/api/submissions"]
  });

  const stats = submissions
    ? {
        total: submissions.length,
        completed: submissions.filter((s) => s.status === "completed").length,
        failed: submissions.filter((s) => s.status === "failed").length,
        processing: submissions.filter((s) => s.status === "processing").length,
        avgResponseTime: Math.round(
          submissions
            .filter((s) => s.responseTime)
            .reduce((acc, s) => acc + parseInt(s.responseTime || "0"), 0) /
            (submissions.filter((s) => s.responseTime).length || 1)
        ),
      }
    : { total: 0, completed: 0, failed: 0, processing: 0, avgResponseTime: 0 };

  const successRate = stats.total > 0 ? ((stats.completed / stats.total) * 100).toFixed(1) : "0";

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/">
                <div className="flex items-center gap-3 cursor-pointer hover-elevate px-2 py-1 rounded-lg">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
                    <Globe className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <div>
                    <h1 className="text-lg font-bold tracking-tight text-foreground" data-testid="heading-app-title">
                      DTCC Market Explorer
                    </h1>
                    <p className="text-xs text-muted-foreground">Admin Dashboard</p>
                  </div>
                </div>
              </Link>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <section className="py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="text-3xl font-bold tracking-tight mb-2" data-testid="heading-admin-dashboard">
              System Monitoring
            </h2>
            <p className="text-muted-foreground">
              Track submission metrics and webhook performance
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card data-testid="card-stat-total">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Submissions</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-stat-total">{stats.total}</div>
              </CardContent>
            </Card>

            <Card data-testid="card-stat-success">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-chart-2" data-testid="text-stat-success">{successRate}%</div>
              </CardContent>
            </Card>

            <Card data-testid="card-stat-failed">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Failed Requests</CardTitle>
                <XCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-destructive" data-testid="text-stat-failed">{stats.failed}</div>
              </CardContent>
            </Card>

            <Card data-testid="card-stat-response">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Avg Response Time</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-stat-response">{stats.avgResponseTime}ms</div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Submissions Table */}
          <Card data-testid="card-submissions-table">
            <CardHeader>
              <CardTitle data-testid="heading-recent-submissions">Recent Submissions</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <p className="text-center text-muted-foreground py-8">Loading submissions...</p>
              ) : !submissions || submissions.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No submissions yet</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3 px-4 font-medium text-sm">Country</th>
                        <th className="text-left py-3 px-4 font-medium text-sm">Services</th>
                        <th className="text-left py-3 px-4 font-medium text-sm">Status</th>
                        <th className="text-left py-3 px-4 font-medium text-sm">Response Time</th>
                        <th className="text-left py-3 px-4 font-medium text-sm">Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {submissions.slice(0, 20).map((submission) => (
                        <tr
                          key={submission.id}
                          className="border-b border-border hover-elevate"
                          data-testid={`row-submission-${submission.id}`}
                        >
                          <td className="py-3 px-4" data-testid={`cell-country-${submission.id}`}>
                            {submission.country}
                          </td>
                          <td className="py-3 px-4 text-sm text-muted-foreground" data-testid={`cell-services-${submission.id}`}>
                            {Array.isArray(submission.services)
                              ? submission.services.slice(0, 2).join(", ") +
                                (submission.services.length > 2 ? `... (+${submission.services.length - 2})` : "")
                              : String(submission.services)}
                          </td>
                          <td className="py-3 px-4">
                            {submission.status === "completed" && (
                              <Badge className="bg-chart-2/10 text-chart-2 border-chart-2/20">
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                Completed
                              </Badge>
                            )}
                            {submission.status === "failed" && (
                              <Badge className="bg-destructive/10 text-destructive border-destructive/20">
                                <XCircle className="h-3 w-3 mr-1" />
                                Failed
                              </Badge>
                            )}
                            {submission.status === "processing" && (
                              <Badge className="bg-primary/10 text-primary border-primary/20">
                                <Activity className="h-3 w-3 mr-1" />
                                Processing
                              </Badge>
                            )}
                            {submission.status === "pending" && (
                              <Badge className="bg-muted text-muted-foreground">
                                <Clock className="h-3 w-3 mr-1" />
                                Pending
                              </Badge>
                            )}
                          </td>
                          <td className="py-3 px-4 text-sm" data-testid={`cell-response-time-${submission.id}`}>
                            {submission.responseTime ? `${submission.responseTime}ms` : "-"}
                          </td>
                          <td className="py-3 px-4 text-sm text-muted-foreground" data-testid={`cell-created-${submission.id}`}>
                            {formatDistanceToNow(new Date(submission.createdAt), { addSuffix: true })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
