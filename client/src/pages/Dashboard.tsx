import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Project, Evaluation } from '@shared/schema';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ProjectModal } from '@/components/modals/ProjectModal';
import { AuthModal } from '@/components/modals/AuthModal';
import { useLocation } from 'wouter';
import { 
  FolderOpen, 
  Star, 
  BarChart3, 
  Clock,
  Plus,
  Users,
  Calendar,
  Activity
} from 'lucide-react';

export const Dashboard = () => {
  const { userTeam, userProfile } = useAuth();
  const [, setLocation] = useLocation();
  const [projects, setProjects] = useState<Project[]>([]);
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [loading, setLoading] = useState(true);

  // Stats calculations
  const stats = {
    totalProjects: projects.length,
    receivedEvaluations: evaluations.length,
    averageScore: evaluations.length > 0 
      ? (evaluations.reduce((sum, evaluation) => sum + evaluation.totalScore, 0) / evaluations.length / 20).toFixed(1)
      : '0.0',
    pendingEvaluations: 5 // This would be calculated based on available projects to evaluate
  };

  const loadProjects = async () => {
    if (!userTeam) return;
    
    try {
      const q = query(
        collection(db, 'projects'),
        where('teamId', '==', userTeam.id),
        where('isActive', '==', true),
        orderBy('submittedAt', 'desc')
      );
      
      const snapshot = await getDocs(q);
      const projectsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Project[];
      
      setProjects(projectsData);
    } catch (error) {
      console.error('Error loading projects:', error);
    }
  };

  const loadEvaluations = async () => {
    if (!userTeam) return;
    
    try {
      // Get all projects for this team
      const projectIds = projects.map(p => p.id);
      if (projectIds.length === 0) return;
      
      const q = query(
        collection(db, 'evaluations'),
        where('targetProjectId', 'in', projectIds),
        where('isComplete', '==', true),
        orderBy('submittedAt', 'desc')
      );
      
      const snapshot = await getDocs(q);
      const evaluationsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Evaluation[];
      
      setEvaluations(evaluationsData);
    } catch (error) {
      console.error('Error loading evaluations:', error);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await loadProjects();
      setLoading(false);
    };
    
    if (userTeam) {
      loadData();
    }
  }, [userTeam]);

  useEffect(() => {
    if (projects.length > 0) {
      loadEvaluations();
    }
  }, [projects]);

  const getProjectStatus = (project: Project) => {
    const projectEvaluations = evaluations.filter(e => e.targetProjectId === project.id);
    if (projectEvaluations.length === 0) return { label: '신규', color: 'bg-blue-100 text-blue-800' };
    if (projectEvaluations.length < 3) return { label: '평가중', color: 'bg-orange-100 text-orange-800' };
    return { label: '완료', color: 'bg-secondary text-secondary-foreground' };
  };

  const getProjectAverageScore = (projectId: string) => {
    const projectEvaluations = evaluations.filter(e => e.targetProjectId === projectId);
    if (projectEvaluations.length === 0) return 0;
    
    const totalScore = projectEvaluations.reduce((sum, evaluation) => sum + evaluation.totalScore, 0);
    return (totalScore / projectEvaluations.length / 20).toFixed(1);
  };

  if (!userTeam) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">팀에 소속되지 않았습니다</h1>
          <p className="text-muted-foreground mb-4">
            TeamEval을 사용하려면 먼저 팀을 생성하거나 팀에 가입해야 합니다.
          </p>
          <Button onClick={() => setShowAuthModal(true)} data-testid="button-create-team">
            팀 생성하기
          </Button>
        </div>
        
        <AuthModal 
          open={showAuthModal} 
          onOpenChange={setShowAuthModal}
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Dashboard Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-dashboard-title">
            대시보드
          </h1>
          <p className="text-muted-foreground" data-testid="text-team-name">
            {userTeam.name}의 프로젝트 평가 현황
          </p>
        </div>
        <div className="flex gap-3 mt-4 lg:mt-0">
          <Button 
            onClick={() => setShowProjectModal(true)}
            className="flex items-center gap-2"
            data-testid="button-add-project"
          >
            <Plus className="w-4 h-4" />
            프로젝트 등록
          </Button>
          <Button 
            variant="outline"
            onClick={() => setLocation('/evaluations')}
            data-testid="button-evaluate"
          >
            평가하기
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card data-testid="card-total-projects">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="flex-1">
                <p className="text-sm font-medium text-muted-foreground">등록된 프로젝트</p>
                <p className="text-2xl font-bold text-foreground">{stats.totalProjects}</p>
              </div>
              <div className="bg-primary/10 p-3 rounded-full">
                <FolderOpen className="w-6 h-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card data-testid="card-received-evaluations">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="flex-1">
                <p className="text-sm font-medium text-muted-foreground">받은 평가</p>
                <p className="text-2xl font-bold text-foreground">{stats.receivedEvaluations}</p>
              </div>
              <div className="bg-secondary/10 p-3 rounded-full">
                <Star className="w-6 h-6 text-secondary" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card data-testid="card-average-score">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="flex-1">
                <p className="text-sm font-medium text-muted-foreground">평균 점수</p>
                <p className="text-2xl font-bold text-foreground">
                  {stats.averageScore}<span className="text-sm text-muted-foreground">/5.0</span>
                </p>
              </div>
              <div className="bg-accent/10 p-3 rounded-full">
                <BarChart3 className="w-6 h-6 text-accent" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card data-testid="card-pending-evaluations">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="flex-1">
                <p className="text-sm font-medium text-muted-foreground">진행 중인 평가</p>
                <p className="text-2xl font-bold text-foreground">{stats.pendingEvaluations}</p>
              </div>
              <div className="bg-orange-100 p-3 rounded-full">
                <Clock className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Recent Projects */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2" data-testid="text-recent-projects-title">
                <FolderOpen className="w-5 h-5" />
                최근 프로젝트
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : projects.length === 0 ? (
                <div className="text-center py-8" data-testid="text-no-projects">
                  <FolderOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground mb-4">등록된 프로젝트가 없습니다</p>
                  <Button onClick={() => setShowProjectModal(true)} data-testid="button-add-first-project">
                    첫 프로젝트 등록하기
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {projects.map((project) => {
                    const status = getProjectStatus(project);
                    const averageScore = getProjectAverageScore(project.id);
                    const projectEvaluationCount = evaluations.filter(e => e.targetProjectId === project.id).length;
                    
                    return (
                      <div
                        key={project.id}
                        className="flex items-center justify-between p-4 bg-muted rounded-lg"
                        data-testid={`card-project-${project.id}`}
                      >
                        <div className="flex-1">
                          <h4 className="font-semibold text-foreground" data-testid={`text-project-name-${project.id}`}>
                            {project.name}
                          </h4>
                          <p className="text-sm text-muted-foreground" data-testid={`text-project-tech-${project.id}`}>
                            {project.techStack.join(', ')}
                          </p>
                          <div className="flex items-center mt-2 gap-4">
                            <Badge className={status.color} data-testid={`badge-project-status-${project.id}`}>
                              {status.label}
                            </Badge>
                            <span className="text-xs text-muted-foreground" data-testid={`text-project-evaluations-${project.id}`}>
                              평가 {projectEvaluationCount}개
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold text-foreground" data-testid={`text-project-score-${project.id}`}>
                            {averageScore}
                          </div>
                          <div className="text-xs text-muted-foreground">평균 점수</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Team Info & Quick Actions */}
        <div className="space-y-6">
          {/* Team Info */}
          <Card data-testid="card-team-info">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                팀 정보
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">팀명</p>
                <p className="font-medium text-foreground" data-testid="text-team-name-detail">
                  {userTeam.name}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">구성원</p>
                <div className="flex -space-x-2 mt-1">
                  {userTeam.members.slice(0, 4).map((member, index) => (
                    <div
                      key={index}
                      className="w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-xs font-medium border-2 border-background"
                      title={member.name}
                      data-testid={`avatar-member-${index}`}
                    >
                      {member.name.charAt(0)}
                    </div>
                  ))}
                  {userTeam.members.length > 4 && (
                    <div className="w-8 h-8 bg-gray-500 text-white rounded-full flex items-center justify-center text-xs font-medium border-2 border-background">
                      +{userTeam.members.length - 4}
                    </div>
                  )}
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">생성일</p>
                <p className="font-medium text-foreground" data-testid="text-team-created">
                  {new Date(userTeam.createdAt).toLocaleDateString('ko-KR')}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card data-testid="card-recent-activity">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5" />
                최근 활동
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {evaluations.slice(0, 3).map((evaluation, index) => (
                  <div key={evaluation.id} className="flex items-start space-x-3" data-testid={`activity-${index}`}>
                    <div className="w-2 h-2 bg-primary rounded-full mt-2"></div>
                    <div>
                      <p className="text-sm text-foreground">새로운 평가가 접수되었습니다</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(evaluation.submittedAt).toLocaleDateString('ko-KR')}
                      </p>
                    </div>
                  </div>
                ))}
                {evaluations.length === 0 && (
                  <div className="text-center py-4" data-testid="text-no-activity">
                    <Calendar className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">최근 활동이 없습니다</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <ProjectModal 
        open={showProjectModal} 
        onOpenChange={setShowProjectModal}
        onProjectCreated={loadProjects}
      />
    </div>
  );
};
