'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, FileText, Clock, CheckCircle, AlertCircle, UserPlus } from 'lucide-react';
import { api } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

export default function DashboardPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [stats, setStats] = useState<any>(null);
  const [recentIssues, setRecentIssues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [trackingOfficers, setTrackingOfficers] = useState<any[]>([]);
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<any>(null);
  const [selectedOfficer, setSelectedOfficer] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canAssignIssues = user?.role === 'PROJECT_MANAGER';

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsResponse, issuesResponse] = await Promise.all([
          api.get('/issues/dashboard/stats'),
          api.get('/issues?limit=5'),
        ]);
        setStats(statsResponse.data);
        setRecentIssues(issuesResponse.data.data || []);
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };

    const fetchTrackingOfficers = async () => {
      try {
        const response = await api.get('/users');
        const officers = response.data.filter((u: any) => {
          const roleName = u.role?.name || u.role?.role?.name;
          return roleName === 'TRACKING_OFFICER';
        });
        console.log('All users:', response.data);
        console.log('Tracking officers:', officers);
        setTrackingOfficers(officers);
      } catch (error) {
        console.error('Failed to fetch tracking officers:', error);
      }
    };

    fetchData();
    if (canAssignIssues) {
      fetchTrackingOfficers();
    }
  }, [canAssignIssues]);

  const handleAssignIssue = async () => {
    console.log('handleAssignIssue called', { selectedIssue, selectedOfficer });
    console.log('selectedOfficer value:', selectedOfficer);
    console.log('selectedOfficer type:', typeof selectedOfficer);
    console.log('selectedIssue value:', selectedIssue);
    console.log('selectedIssue type:', typeof selectedIssue);
    if (!selectedIssue || !selectedOfficer || selectedOfficer === 'none' || selectedOfficer === '') {
      console.log('Missing or invalid data:', { selectedIssue: !!selectedIssue, selectedOfficer: !!selectedOfficer, selectedOfficerValue: selectedOfficer, selectedIssueValue: selectedIssue });
      toast({
        title: 'Error',
        description: 'Please select both an issue and a tracking officer',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      console.log('Sending assignment request...');
      const response = await api.post('/assignments', {
        issueId: selectedIssue.id,
        assignedToId: selectedOfficer,
      });
      console.log('Assignment response:', response.data);
      toast({
        title: 'Success',
        description: 'Issue assigned successfully',
      });
      setIsAssignDialogOpen(false);
      setSelectedIssue(null);
      setSelectedOfficer('');
      // Refresh data
      const [statsResponse, issuesResponse] = await Promise.all([
        api.get('/issues/dashboard/stats'),
        api.get('/issues?limit=5'),
      ]);
      setStats(statsResponse.data);
      setRecentIssues(issuesResponse.data.data || []);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to assign issue',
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, {user?.firstName} {user?.lastName}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className={canAssignIssues ? 'cursor-pointer hover:shadow-md transition-shadow' : ''} onClick={() => canAssignIssues && setIsAssignDialogOpen(true)}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Issues</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalIssues || 0}</div>
          </CardContent>
        </Card>

        <Card className={canAssignIssues ? 'cursor-pointer hover:shadow-md transition-shadow' : ''} onClick={() => canAssignIssues && setIsAssignDialogOpen(true)}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Issues</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.pendingIssues || 0}</div>
          </CardContent>
        </Card>

        <Card className={canAssignIssues ? 'cursor-pointer hover:shadow-md transition-shadow' : ''} onClick={() => canAssignIssues && setIsAssignDialogOpen(true)}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed Issues</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.completedIssues || 0}</div>
          </CardContent>
        </Card>

        <Card className={canAssignIssues ? 'cursor-pointer hover:shadow-md transition-shadow' : ''} onClick={() => canAssignIssues && setIsAssignDialogOpen(true)}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue Issues</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats?.overdueIssues || 0}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Issues</CardTitle>
          <CardDescription>Latest issues and their status</CardDescription>
        </CardHeader>
        <CardContent>
          {recentIssues.length === 0 ? (
            <p className="text-muted-foreground">No issues found</p>
          ) : (
            <div className="space-y-4">
              {recentIssues.map((issue) => (
                <div key={issue.id} className="flex items-center justify-between border-b pb-4 last:border-0">
                  <div className="space-y-1">
                    <p className="font-medium">{issue.title}</p>
                    <p className="text-sm text-muted-foreground">{issue.trackingNumber}</p>
                  </div>
                  <div className="flex gap-2">
                    <Badge className={getStatusColor(issue.status)}>
                      {issue.status.replace('_', ' ')}
                    </Badge>
                    <Badge className={getPriorityColor(issue.priority)}>
                      {issue.priority}
                    </Badge>
                    {canAssignIssues && issue.status !== 'ASSIGNED' && issue.status !== 'IN_PROGRESS' && issue.status !== 'PENDING_VERIFICATION' && issue.status !== 'VERIFIED' && issue.status !== 'CLOSED' && issue.status !== 'REJECTED' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          console.log('Assign button clicked for issue:', issue.id);
                          setSelectedIssue(issue);
                          setIsAssignDialogOpen(true);
                        }}
                      >
                        <UserPlus className="mr-2 h-4 w-4" />
                        Assign
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Assign Issue Dialog */}
      <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Issue to Tracking Officer</DialogTitle>
            <DialogDescription>
              Select a tracking officer to assign this issue to
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Issue</Label>
              <p className="text-sm font-medium">{selectedIssue?.title}</p>
              <p className="text-sm text-muted-foreground">{selectedIssue?.trackingNumber}</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="officer">Tracking Officer</Label>
              <Select value={selectedOfficer} onValueChange={(value) => {
                console.log('Officer selected:', value);
                setSelectedOfficer(value);
              }}>
                <SelectTrigger>
                  <SelectValue placeholder={trackingOfficers.length === 0 ? "No tracking officers available" : "Select tracking officer"} />
                </SelectTrigger>
                <SelectContent>
                  {trackingOfficers.length === 0 ? (
                    <SelectItem value="none" disabled>
                      No tracking officers found
                    </SelectItem>
                  ) : (
                    trackingOfficers.map((officer) => (
                      <SelectItem key={officer.id} value={officer.id}>
                        {officer.firstName} {officer.lastName} (ID: {officer.id})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              {trackingOfficers.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  Please create a user with TRACKING_OFFICER role first
                </p>
              )}
              {selectedOfficer && selectedOfficer !== 'none' && (
                <p className="text-xs text-green-600">
                  Selected: {trackingOfficers.find(o => o.id === selectedOfficer)?.firstName} {trackingOfficers.find(o => o.id === selectedOfficer)?.lastName}
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setIsAssignDialogOpen(false);
              setSelectedIssue(null);
              setSelectedOfficer('');
            }}>
              Cancel
            </Button>
            <Button onClick={handleAssignIssue} disabled={isSubmitting || !selectedOfficer || selectedOfficer === 'none'}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Assigning...
                </>
              ) : (
                'Assign Issue'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
