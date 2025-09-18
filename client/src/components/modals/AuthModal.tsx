import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Team } from '@shared/schema';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'wouter';

interface AuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface TeamFormData {
  teamName: string;
  leaderEmail: string;
  leaderPassword: string;
  leaderName: string;
  members: string;
}

interface LoginFormData {
  email: string;
  password: string;
}

export const AuthModal = ({ open, onOpenChange }: AuthModalProps) => {
  const { signup, login, createTeam } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  const [teamForm, setTeamForm] = useState<TeamFormData>({
    teamName: '',
    leaderEmail: '',
    leaderPassword: '',
    leaderName: '',
    members: ''
  });

  const [loginForm, setLoginForm] = useState<LoginFormData>({
    email: '',
    password: ''
  });

  const [loading, setLoading] = useState(false);

  const handleTeamRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!teamForm.teamName || !teamForm.leaderEmail || !teamForm.leaderPassword || !teamForm.leaderName) {
      toast({
        title: "입력 오류",
        description: "모든 필수 항목을 입력해주세요.",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    
    try {
      // Create user account
      await signup(teamForm.leaderEmail, teamForm.leaderPassword, teamForm.leaderName);
      
      // Parse members (optional)
      const members: Team['members'] = [
        {
          name: teamForm.leaderName,
          email: teamForm.leaderEmail,
          role: 'leader' as const
        }
      ];

      if (teamForm.members.trim()) {
        const memberLines = teamForm.members.split('\n').filter(line => line.trim());
        memberLines.forEach(line => {
          const parts = line.trim().split(/\s+/);
          if (parts.length >= 2) {
            members.push({
              name: parts[0],
              email: parts[1],
              role: 'member' as const
            });
          }
        });
      }

      // Create team
      await createTeam({
        name: teamForm.teamName,
        members
      });

      toast({
        title: "팀 등록 완료",
        description: "팀이 성공적으로 등록되었습니다.",
      });

      onOpenChange(false);
      setLocation('/dashboard');
    } catch (error: any) {
      toast({
        title: "등록 실패",
        description: error.message || "팀 등록 중 오류가 발생했습니다.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!loginForm.email || !loginForm.password) {
      toast({
        title: "입력 오류",
        description: "이메일과 비밀번호를 입력해주세요.",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    
    try {
      await login(loginForm.email, loginForm.password);
      
      toast({
        title: "로그인 성공",
        description: "환영합니다!",
      });

      onOpenChange(false);
      setLocation('/dashboard');
    } catch (error: any) {
      toast({
        title: "로그인 실패",
        description: error.message || "로그인 중 오류가 발생했습니다.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle data-testid="text-auth-modal-title">TeamEval</DialogTitle>
        </DialogHeader>
        
        <Tabs defaultValue="register" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="register" data-testid="tab-register">팀 등록</TabsTrigger>
            <TabsTrigger value="login" data-testid="tab-login">로그인</TabsTrigger>
          </TabsList>
          
          <TabsContent value="register">
            <form onSubmit={handleTeamRegister} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="teamName">팀명 *</Label>
                <Input
                  id="teamName"
                  value={teamForm.teamName}
                  onChange={(e) => setTeamForm(prev => ({ ...prev, teamName: e.target.value }))}
                  placeholder="팀 이름을 입력하세요"
                  disabled={loading}
                  data-testid="input-team-name"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="leaderName">팀장 이름 *</Label>
                <Input
                  id="leaderName"
                  value={teamForm.leaderName}
                  onChange={(e) => setTeamForm(prev => ({ ...prev, leaderName: e.target.value }))}
                  placeholder="이름을 입력하세요"
                  disabled={loading}
                  data-testid="input-leader-name"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="leaderEmail">팀장 이메일 *</Label>
                <Input
                  id="leaderEmail"
                  type="email"
                  value={teamForm.leaderEmail}
                  onChange={(e) => setTeamForm(prev => ({ ...prev, leaderEmail: e.target.value }))}
                  placeholder="이메일 주소를 입력하세요"
                  disabled={loading}
                  data-testid="input-leader-email"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="leaderPassword">비밀번호 *</Label>
                <Input
                  id="leaderPassword"
                  type="password"
                  value={teamForm.leaderPassword}
                  onChange={(e) => setTeamForm(prev => ({ ...prev, leaderPassword: e.target.value }))}
                  placeholder="비밀번호를 입력하세요"
                  disabled={loading}
                  data-testid="input-leader-password"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="members">팀 구성원 (선택사항)</Label>
                <Textarea
                  id="members"
                  value={teamForm.members}
                  onChange={(e) => setTeamForm(prev => ({ ...prev, members: e.target.value }))}
                  placeholder="구성원 이름과 이메일을 입력하세요 (한 줄씩)&#10;예: 김철수 kim@example.com"
                  rows={3}
                  disabled={loading}
                  data-testid="textarea-members"
                />
              </div>
              
              <div className="flex gap-3 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => onOpenChange(false)}
                  disabled={loading}
                  className="flex-1"
                  data-testid="button-cancel"
                >
                  취소
                </Button>
                <Button 
                  type="submit" 
                  disabled={loading}
                  className="flex-1"
                  data-testid="button-register-team"
                >
                  {loading ? '등록 중...' : '등록'}
                </Button>
              </div>
            </form>
          </TabsContent>
          
          <TabsContent value="login">
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="loginEmail">이메일</Label>
                <Input
                  id="loginEmail"
                  type="email"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="이메일 주소를 입력하세요"
                  disabled={loading}
                  data-testid="input-login-email"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="loginPassword">비밀번호</Label>
                <Input
                  id="loginPassword"
                  type="password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm(prev => ({ ...prev, password: e.target.value }))}
                  placeholder="비밀번호를 입력하세요"
                  disabled={loading}
                  data-testid="input-login-password"
                />
              </div>
              
              <div className="flex gap-3 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => onOpenChange(false)}
                  disabled={loading}
                  className="flex-1"
                  data-testid="button-cancel-login"
                >
                  취소
                </Button>
                <Button 
                  type="submit" 
                  disabled={loading}
                  className="flex-1"
                  data-testid="button-login"
                >
                  {loading ? '로그인 중...' : '로그인'}
                </Button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
