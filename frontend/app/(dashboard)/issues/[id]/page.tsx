'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Loader2, ArrowLeft, CheckCircle, XCircle, Clock, Send, Play, Flag, Shield } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';

export default function IssueDetailPage() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const issueId = params.id as string;
  
  const [issue, setIssue] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSendToDeveloperDialogOpen, setIsSendToDeveloperDialogOpen] = useState(false);
  const [isStartTaskDialogOpen, setIsStartTaskDialogOpen] = useState(false);
  const [isFinishTaskDialogOpen, setIsFinishTaskDialogOpen] = useState(false);
  const [isVerifyDialogOpen, setIsVerifyDialogOpen] = useState(false);
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [taskDetails, setTaskDetails] = useState('');
  const [completionNotes, setCompletionNotes] = useState('');
  const [actualHours, setActualHours] = useState('');
  const [verificationNotes, setVerificationNotes] = useState('');
  const [isAccepted, setIsAccepted] = useState(true);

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

  const handleSendToDeveloper = async () => {
    setIsSubmitting(true);
    try {
      await api.post(`/issues/${issueId}/send-to-developer`, {
        additionalInfo,
      });
      toast({
        title: 'Success',
        description: 'Issue sent to developer team',
      });
      setIsSendToDeveloperDialogOpen(false);
      setAdditionalInfo('');
      fetchIssue();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to send to developer team',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartTask = async () => {
    setIsSubmitting(true);
    try {
      await api.post(`/issues/${issueId}/start-task`, {
        taskDetails,
      });
      toast({
        title: 'Success',
        description: 'Task started successfully',
      });
      setIsStartTaskDialogOpen(false);
      setTaskDetails('');
      fetchIssue();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to start task',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinishTask = async () => {
    setIsSubmitting(true);
    try {
      await api.post(`/issues/${issueId}/finish-task`, {
        completionNotes,
        actualHours: actualHours ? parseFloat(actualHours) : undefined,
      });
      toast({
        title: 'Success',
        description: 'Task finished and sent to project manager for verification',
      });
      setIsFinishTaskDialogOpen(false);
      setCompletionNotes('');
      setActualHours('');
      fetchIssue();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to finish task',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerify = async () => {
    setIsSubmitting(true);
    try {
      await api.post(`/issues/${issueId}/verify`, {
        verificationNotes,
        isAccepted,
      });
      toast({
        title: 'Success',
        description: isAccepted ? 'Issue verified and accepted' : 'Issue verification rejected',
      });
      setIsVerifyDialogOpen(false);
      setVerificationNotes('');
      setIsAccepted(true);
      fetchIssue();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to verify issue',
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

            {(user?.role === 'TRACKING_OFFICER' || user?.role === 'PROJECT_MANAGER') && (issue.status === 'ASSIGNED' || issue.status === 'UNDER_REVIEW') && (
              <Dialog open={isSendToDeveloperDialogOpen} onOpenChange={setIsSendToDeveloperDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="w-full">
                    <Send className="mr-2 h-4 w-4" />
                    Send to Developer Team
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Send to Developer Team</DialogTitle>
                    <DialogDescription>
                      Add additional information for the developer team
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="additionalInfo">Additional Information</Label>
                      <Textarea
                        id="additionalInfo"
                        value={additionalInfo}
                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setAdditionalInfo(e.target.value)}
                        placeholder="Enter any additional details, requirements, or context for the developer team..."
                        rows={4}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsSendToDeveloperDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleSendToDeveloper} disabled={isSubmitting}>
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        'Send to Developer'
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}

            {(user?.role === 'DEVELOPER_TEAM' || user?.role === 'TRACKING_OFFICER') && issue.status === 'ASSIGNED' && (
              <Dialog open={isStartTaskDialogOpen} onOpenChange={setIsStartTaskDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="w-full">
                    <Play className="mr-2 h-4 w-4" />
                    Start Task
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Start Task</DialogTitle>
                    <DialogDescription>
                      Provide details about how you plan to approach this task
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="taskDetails">Task Details</Label>
                      <Textarea
                        id="taskDetails"
                        value={taskDetails}
                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setTaskDetails(e.target.value)}
                        placeholder="Describe your approach, estimated time, or any relevant technical details..."
                        rows={4}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsStartTaskDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleStartTask} disabled={isSubmitting}>
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Starting...
                        </>
                      ) : (
                        'Start Task'
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}

            {(user?.role === 'DEVELOPER_TEAM' || user?.role === 'TRACKING_OFFICER') && issue.status === 'UNDER_IMPLEMENTATION' && (
              <Dialog open={isFinishTaskDialogOpen} onOpenChange={setIsFinishTaskDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="w-full">
                    <Flag className="mr-2 h-4 w-4" />
                    Finish Task
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Finish Task</DialogTitle>
                    <DialogDescription>
                      Provide completion notes and actual hours spent. This will send the issue to the project manager for verification.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="completionNotes">Completion Notes</Label>
                      <Textarea
                        id="completionNotes"
                        value={completionNotes}
                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setCompletionNotes(e.target.value)}
                        placeholder="Describe what was implemented, any challenges faced, or important notes for verification..."
                        rows={4}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="actualHours">Actual Hours Spent</Label>
                      <Input
                        id="actualHours"
                        type="number"
                        step="0.5"
                        value={actualHours}
                        onChange={(e) => setActualHours(e.target.value)}
                        placeholder="Enter hours spent on this task"
                      />
                    </div>
                    {issue.slaDeadline && (
                      <div className="rounded-md bg-muted p-3 text-sm">
                        <p className="font-medium">SLA Deadline</p>
                        <p className={new Date(issue.slaDeadline) < new Date() ? 'text-red-600' : 'text-green-600'}>
                          {new Date(issue.slaDeadline).toLocaleString()}
                          {new Date(issue.slaDeadline) < new Date() && ' (OVERDUE)'}
                        </p>
                      </div>
                    )}
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsFinishTaskDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleFinishTask} disabled={isSubmitting}>
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Finishing...
                        </>
                      ) : (
                        'Finish & Send for Verification'
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}

            {(user?.role === 'PROJECT_MANAGER' || user?.role === 'INSTITUTION_USER' || user?.role === 'SYSTEM_ADMIN') && issue.status === 'UNDER_VERIFICATION' && (
              <Dialog open={isVerifyDialogOpen} onOpenChange={setIsVerifyDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="w-full bg-green-600 hover:bg-green-700">
                    <Shield className="mr-2 h-4 w-4" />
                    Verify Resolution
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Verify Issue Resolution</DialogTitle>
                    <DialogDescription>
                      Review the completed work and decide whether to accept or reject the resolution
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="rounded-md bg-muted p-4 text-sm">
                      <p className="font-medium mb-2">Completion Details:</p>
                      <p className="text-muted-foreground">
                        {issue.comments?.filter((c: any) => c.content.includes('Task completed')).slice(-1)[0]?.content || 'No completion notes available'}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label>Verification Decision</Label>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant={isAccepted ? 'default' : 'outline'}
                          className={isAccepted ? 'bg-green-600 hover:bg-green-700' : ''}
                          onClick={() => setIsAccepted(true)}
                        >
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Accept
                        </Button>
                        <Button
                          type="button"
                          variant={!isAccepted ? 'destructive' : 'outline'}
                          onClick={() => setIsAccepted(false)}
                        >
                          <XCircle className="mr-2 h-4 w-4" />
                          Reject
                        </Button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="verificationNotes">Verification Notes</Label>
                      <Textarea
                        id="verificationNotes"
                        value={verificationNotes}
                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setVerificationNotes(e.target.value)}
                        placeholder="Provide feedback on the resolution..."
                        rows={4}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsVerifyDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      onClick={handleVerify}
                      disabled={isSubmitting}
                      className={isAccepted ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Verifying...
                        </>
                      ) : (
                        isAccepted ? 'Accept Resolution' : 'Reject Resolution'
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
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
