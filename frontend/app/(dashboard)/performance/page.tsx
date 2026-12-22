'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, TrendingUp, Clock, CheckCircle, AlertCircle, BarChart3, Users, Building2, Target } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

export default function PerformanceDashboardPage() {
  const { user } = useAuth();
  const [performance, setPerformance] = useState<any>(null);
  const [commissionerData, setCommissionerData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const isProjectManager = user?.role === 'PROJECT_MANAGER';
  const isCommissioner = user?.role === 'COMMISSIONER';

  useEffect(() => {
    fetchPerformance();
  }, []);

  const fetchPerformance = async () => {
    try {
      setLoading(true);
      if (isCommissioner) {
        const response = await api.get('/issues/dashboard/commissioner');
        setCommissionerData(response.data);
      } else {
        const response = await api.get('/issues/performance/dashboard');
        setPerformance(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch performance data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      SUBMITTED: 'bg-blue-100 text-blue-800',
      UNDER_REVIEW: 'bg-yellow-100 text-yellow-800',
      APPROVED: 'bg-green-100 text-green-800',
      REJECTED: 'bg-red-100 text-red-800',
      ASSIGNED: 'bg-purple-100 text-purple-800',
      UNDER_IMPLEMENTATION: 'bg-indigo-100 text-indigo-800',
      UNDER_VERIFICATION: 'bg-pink-100 text-pink-800',
      VERIFIED: 'bg-teal-100 text-teal-800',
      CLOSED: 'bg-gray-100 text-gray-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      CRITICAL: 'bg-red-100 text-red-800',
      HIGH: 'bg-orange-100 text-orange-800',
      MEDIUM: 'bg-yellow-100 text-yellow-800',
      LOW: 'bg-green-100 text-green-800',
    };
    return colors[priority] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (isCommissioner) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Commissioner Performance Dashboard</h1>
          <p className="text-muted-foreground">
            System-wide issue resolution metrics and institutional performance
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Issues</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{commissionerData?.totalIssues || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Solved Issues</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{commissionerData?.solvedIssues || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">In Progress</CardTitle>
              <Clock className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{commissionerData?.inProgressIssues || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Overdue</CardTitle>
              <AlertCircle className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{commissionerData?.overdueIssues || 0}</div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Resolution Rate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="text-3xl font-bold">
                  {commissionerData?.totalIssues > 0 
                    ? Math.round((commissionerData.solvedIssues / commissionerData.totalIssues) * 100) 
                    : 0}%
                </div>
                <Progress 
                  value={commissionerData?.totalIssues > 0 
                    ? (commissionerData.solvedIssues / commissionerData.totalIssues) * 100 
                    : 0} 
                />
                <p className="text-sm text-muted-foreground">
                  {commissionerData?.solvedIssues || 0} of {commissionerData?.totalIssues || 0} issues resolved
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Pending Approval
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{commissionerData?.pendingApproval || 0}</div>
              <p className="text-sm text-muted-foreground mt-2">
                Issues awaiting approval
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                Rejected Issues
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{commissionerData?.rejectedIssues || 0}</div>
              <p className="text-sm text-muted-foreground mt-2">
                Issues that were rejected
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Issues by Institution</CardTitle>
              <CardDescription>Distribution across institutions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {commissionerData?.byInstitution?.slice(0, 5).map((item: any, index: number) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-sm">Institution {item.institutionId?.slice(0, 8)}...</span>
                    <Badge variant="secondary">{item._count.id}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Issues by Module</CardTitle>
              <CardDescription>Distribution across system modules</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {commissionerData?.byModule?.slice(0, 5).map((item: any, index: number) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-sm">Module {item.moduleId?.slice(0, 8)}...</span>
                    <Badge variant="secondary">{item._count.id}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Issues by Priority</CardTitle>
            <CardDescription>System-wide priority distribution</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4">
              {commissionerData?.byPriority?.map((item: any) => (
                <div key={item.priority} className="text-center">
                  <Badge className={getPriorityColor(item.priority)}>
                    {item.priority}
                  </Badge>
                  <div className="text-2xl font-bold mt-2">{item._count.id}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Development Status</CardTitle>
            <CardDescription>Progress across development stages</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {commissionerData?.byDevelopmentStatus?.map((item: any) => (
                <div key={item.developmentStatus} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{item.developmentStatus.replace('_', ' ')}</span>
                    <span className="text-sm text-muted-foreground">{item._count.id} issues</span>
                  </div>
                  <Progress 
                    value={commissionerData?.totalIssues > 0 
                      ? (item._count.id / commissionerData.totalIssues) * 100 
                      : 0} 
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Project Manager Performance Dashboard</h1>
        <p className="text-muted-foreground">
          Track your team's issue resolution performance and metrics
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Assigned</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{performance?.totalAssigned || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{performance?.completedIssues || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{performance?.completionRate || 0}%</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{performance?.avgCompletionTimeHours || 0}h</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Issues by Status</CardTitle>
            <CardDescription>Distribution of issues across different statuses</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {performance?.issuesByStatus?.map((item: any) => (
                <div key={item.status} className="flex items-center justify-between">
                  <Badge className={getStatusColor(item.status)}>
                    {item.status.replace('_', ' ')}
                  </Badge>
                  <span className="font-medium">{item.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Issues by Priority</CardTitle>
            <CardDescription>Distribution of issues by priority level</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {performance?.issuesByPriority?.map((item: any) => (
                <div key={item.priority} className="flex items-center justify-between">
                  <Badge className={getPriorityColor(item.priority)}>
                    {item.priority}
                  </Badge>
                  <span className="font-medium">{item.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>Latest issues and their current status</CardDescription>
        </CardHeader>
        <CardContent>
          {performance?.recentActivity?.length === 0 ? (
            <p className="text-muted-foreground">No recent activity</p>
          ) : (
            <div className="space-y-4">
              {performance?.recentActivity?.map((issue: any) => (
                <div key={issue.id} className="flex items-center justify-between border-b pb-4 last:border-0">
                  <div className="space-y-1">
                    <p className="font-medium">{issue.title}</p>
                    <p className="text-sm text-muted-foreground">{issue.trackingNumber}</p>
                    <p className="text-xs text-muted-foreground">
                      Assigned to: {issue.assignedTo ? `${issue.assignedTo.firstName} ${issue.assignedTo.lastName}` : 'Unassigned'}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Badge className={getStatusColor(issue.status)}>
                      {issue.status.replace('_', ' ')}
                    </Badge>
                    {issue.isOverdue && (
                      <Badge className="bg-red-100 text-red-800">
                        <AlertCircle className="mr-1 h-3 w-3" />
                        Overdue
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
