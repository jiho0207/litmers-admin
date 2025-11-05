'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/hooks/use-auth';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function AdminOnlyRoute({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAdmin, user } = useAuth();

  if (!user) {
    return null;
  }

  if (!isAdmin) {
    return (
      <div className="flex h-screen items-center justify-center p-6">
        <Alert variant="destructive" className="max-w-md">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>접근 권한 없음</AlertTitle>
          <AlertDescription>
            이 페이지는 관리자만 접근할 수 있습니다.
          </AlertDescription>
          <Button 
            onClick={() => router.push('/dashboard')} 
            variant="outline" 
            className="mt-4"
          >
            대시보드로 돌아가기
          </Button>
        </Alert>
      </div>
    );
  }

  return <>{children}</>;
}

