'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Loader2, ArrowLeft, CheckCircle, XCircle, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function IssueDetailPage() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const issueId = params.id as string;
  
  const [issue, setIssue] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchIssue();
  }, [issueId]);

  const fetchIssue = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/issues/${issueId}`);
      setIssue(response.data);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch issue details',
        variant: 'destructive',
      });
      router.push('/issues');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    setIsSubmitting(true);
    try {
      await api.post(`/issues/${issueId}/approve`);
      toast({
        title: 'Success',
        description: 'Issue approved successfully',
      });
      fetchIssue();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to approve issue',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReject = async () => {
    setIsSubmitting(true);
    try {
      await api.post(`/issues/${issueId}/reject`);
      toast({
        title: 'Success',
        description: 'Issue rejected',
      });
      fetchIssue();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to reject issue',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      SUBMITTED: 'bg-blue-100 text-blue-800',
      UNDER_REVIEW: 'bg-yellow-100 text-yellow-800',
      RETURNED: 'bg-orange-100 text-orange-800',
      APPROVED: 'bg-green-100 text-green-800',
      REJECTED: 'bg-red-100 text-red-800',
      ASSIGNED: 'bg-purple-100 text-purple-800',
      IN_PROGRESS: 'bg-indigo-100 text-indigo-800',
      PENDING_VERIFICATION: 'bg-pink-100 text-pink-800',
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

  if (!issue) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-muted-foreground">Issue not found</p>
      </div>
    );
  }

  const canApprove = user?.role === 'INSTITUTION_HEAD' || user?.role === 'PROJECT_MANAGER' || user?.role === 'SYSTEM_ADMIN';
  const canReject = user?.role === 'INSTITUTION_HEAD' || user?.role === 'PROJECT_MANAGER' || user?.role === 'SYSTEM_ADMIN';

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.push('/issues')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold">{issue.title}</h1>
          <p className="text-muted-foreground">{issue.trackingNumber}</p>
        </div>
        <div className="flex gap-2">
          <Badge className={getStatusColor(issue.status)}>
            {issue.status.replace('_', ' ')}
          </Badge>
          <Badge className={getPriorityColor(issue.priority)}>
            {issue.priority}
          </Badge>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Issue Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-sm font-medium">Description</Label>
              <p className="text-sm text-muted-foreground mt-1">{issue.description}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Organization</Label>
                <p className="text-sm text-muted-foreground mt-1">{issue.organizationName || 'N/A'}</p>
              </div>
              <div>
                <Label className="text-sm font-medium">Project Manager</Label>
                <p className="text-sm text-muted-foreground mt-1">
                  {issue.projectManager ? `${issue.projectManager.firstName} ${issue.projectManager.lastName}` : 'N/A'}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">System</Label>
                <p className="text-sm text-muted-foreground mt-1">{issue.module?.name || 'N/A'}</p>
              </div>
              <div>
                <Label className="text-sm font-medium">Issue Type</Label>
                <p className="text-sm text-muted-foreground mt-1">{issue.issueType?.name || 'N/A'}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Submitted By</Label>
                <p className="text-sm text-muted-foreground mt-1">
                  {issue.submittedBy ? `${issue.submittedBy.firstName} ${issue.submittedBy.lastName}` : 'N/A'}
                </p>
                {issue.submittedBy?.email && (
                  <p className="text-xs text-muted-foreground">{issue.submittedBy.email}</p>
                )}
              </div>
              <div>
                <Label className="text-sm font-medium">Contact Information</Label>
                <p className="text-sm text-muted-foreground mt-1">{issue.contactName}</p>
                <p className="text-xs text-muted-foreground">{issue.contactEmail}</p>
                {issue.contactPhone && (
                  <p className="text-xs text-muted-foreground">{issue.contactPhone}</p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Institution</Label>
                <p className="text-sm text-muted-foreground mt-1">{issue.institution?.name || 'N/A'}</p>
              </div>
              <div>
                <Label className="text-sm font-medium">Created Date</Label>
                <p className="text-sm text-muted-foreground mt-1">
                  {new Date(issue.createdAt).toLocaleDateString()}
                </p>
                <p className="text-xs text-muted-foreground">
                  {new Date(issue.createdAt).toLocaleTimeString()}
                </p>
              </div>
            </div>
            {issue.expectedCompletionDate && (
              <div>
                <Label className="text-sm font-medium">Expected Completion</Label>
                <p className="text-sm text-muted-foreground mt-1">
                  {new Date(issue.expectedCompletionDate).toLocaleDateString()}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {canApprove && issue.status === 'SUBMITTED' && (
              <div className="space-y-2">
                <Button
                  className="w-full"
                  onClick={handleApprove}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle className="mr-2 h-4 w-4" />
                  )}
                  Approve Issue
                </Button>
                <Button
                  variant="destructive"
                  className="w-full"
                  onClick={handleReject}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <XCircle className="mr-2 h-4 w-4" />
                  )}
                  Reject Issue
                </Button>
              </div>
            )}
            {issue.status !== 'SUBMITTED' && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>This issue has already been {issue.status.toLowerCase().replace('_', ' ')}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
