'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, CheckCircle, XCircle, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function AssignmentsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Role-based access control
  const canViewAssignments = user?.role === 'SYSTEM_ADMIN' || user?.role === 'PROJECT_MANAGER' || user?.role === 'TRACKING_OFFICER' || user?.role === 'DEVELOPER_TEAM';

  useEffect(() => {
    fetchAssignments();
  }, []);

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      const response = await api.get('/assignments/user/my-assignments');
      setAssignments(response.data || []);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch assignments',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (id: string) => {
    try {
      await api.put(`/assignments/${id}/accept`, { notes: 'Accepted' });
      toast({ title: 'Success', description: 'Assignment accepted' });
      fetchAssignments();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to accept assignment',
        variant: 'destructive',
      });
    }
  };

  const handleDecline = async (id: string) => {
    try {
      await api.put(`/assignments/${id}/decline`, { reason: 'Declined by user' });
      toast({ title: 'Success', description: 'Assignment declined' });
      fetchAssignments();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to decline assignment',
        variant: 'destructive',
      });
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      PENDING: 'bg-yellow-100 text-yellow-800',
      ACCEPTED: 'bg-green-100 text-green-800',
      DECLINED: 'bg-red-100 text-red-800',
      IN_PROGRESS: 'bg-blue-100 text-blue-800',
      COMPLETED: 'bg-purple-100 text-purple-800',
      REASSIGNED: 'bg-gray-100 text-gray-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <Clock className="h-4 w-4" />;
      case 'ACCEPTED':
        return <CheckCircle className="h-4 w-4" />;
      case 'DECLINED':
        return <XCircle className="h-4 w-4" />;
      default:
        return null;
    }
  };

  if (!canViewAssignments) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">You don't have permission to view assignments</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">My Assignments</h1>
        <p className="text-muted-foreground">Manage your assigned tasks</p>
      </div>

      <div className="grid gap-4">
        {assignments.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              No assignments found
            </CardContent>
          </Card>
        ) : (
          assignments.map((assignment) => (
            <Card key={assignment.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">{assignment.issue?.title}</CardTitle>
                    <CardDescription>
                      {assignment.issue?.trackingNumber} • {assignment.issue?.institution?.name}
                    </CardDescription>
                  </div>
                  <Badge className={getStatusColor(assignment.status)}>
                    {getStatusIcon(assignment.status)}
                    <span className="ml-1">{assignment.status}</span>
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Priority:</span> {assignment.issue?.priority}
                    </div>
                    <div>
                      <span className="font-medium">Status:</span> {assignment.issue?.status}
                    </div>
                    <div>
                      <span className="font-medium">Assigned By:</span> {assignment.assignedBy?.firstName} {assignment.assignedBy?.lastName}
                    </div>
                    <div>
                      <span className="font-medium">Deadline:</span> {assignment.deadline ? new Date(assignment.deadline).toLocaleDateString() : 'Not set'}
                    </div>
                  </div>

                  {assignment.expectedDeliverables && (
                    <div>
                      <span className="font-medium text-sm">Expected Deliverables:</span>
                      <p className="text-sm text-muted-foreground mt-1">{assignment.expectedDeliverables}</p>
                    </div>
                  )}

                  {assignment.status === 'PENDING' && (
                    <div className="flex gap-2">
                      <Button onClick={() => handleAccept(assignment.id)} size="sm">
                        Accept
                      </Button>
                      <Button onClick={() => handleDecline(assignment.id)} variant="outline" size="sm">
                        Decline
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
