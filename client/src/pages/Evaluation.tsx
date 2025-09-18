import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { collection, query, where, getDocs, addDoc, doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Project, InsertEvaluation } from '@shared/schema';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { StarRating } from '@/components/StarRating';
import { useLocation } from 'wouter';
import { ArrowLeft, ArrowRight, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface EvaluationState {
  scores: {
    codeQuality: {
      readability: number;
      consistency: number;
      modularity: number;
      errorHandling: number;
      security: number;
    };
    functionality: {
      requirements: number;
      stability: number;
      performance: number;
      compatibility: number;
    };
    uiux: {
      interface: number;
      userExperience: number;
      responsive: number;
      accessibility: number;
    };
    technical: {
      architecture: number;
      dataManagement: number;
      apiDesign: number;
    };
    testing: {
      coverage: number;
      qualityTools: number;
    };
    documentation: {
      projectDocs: number;
      codeDocs: number;
    };
  };
  feedback: {
    strengths: string;
    improvements: string;
    recommendations: string;
    overall: string;
  };
  specialRecognition: string[];
}

const initialState: EvaluationState = {
  scores: {
    codeQuality: {
      readability: 0,
      consistency: 0,
      modularity: 0,
      errorHandling: 0,
      security: 0
    },
    functionality: {
      requirements: 0,
      stability: 0,
      performance: 0,
      compatibility: 0
    },
    uiux: {
      interface: 0,
      userExperience: 0,
      responsive: 0,
      accessibility: 0
    },
    technical: {
      architecture: 0,
      dataManagement: 0,
      apiDesign: 0
    },
    testing: {
      coverage: 0,
      qualityTools: 0
    },
    documentation: {
      projectDocs: 0,
      codeDocs: 0
    }
  },
  feedback: {
    strengths: '',
    improvements: '',
    recommendations: '',
    overall: ''
  },
  specialRecognition: []
};

export const Evaluation = () => {
  const { userTeam } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [currentSection, setCurrentSection] = useState(0);
  const [evaluationState, setEvaluationState] = useState<EvaluationState>(initialState);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const sections = [
    { title: '코드 품질 및 구조', weight: 25 },
    { title: '기능성 및 완성도', weight: 20 },
    { title: 'UI/UX 설계', weight: 20 },
    { title: '기술적 구현', weight: 15 },
    { title: '테스트 및 품질 보증', weight: 10 },
    { title: '문서화 및 협업', weight: 10 }
  ];

  const loadAvailableProjects = async () => {
    if (!userTeam) return;

    try {
      // Get all projects except our own team's
      const q = query(
        collection(db, 'projects'),
        where('teamId', '!=', userTeam.id),
        where('isActive', '==', true)
      );
      
      const snapshot = await getDocs(q);
      const projectsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Project[];
      
      setProjects(projectsData);
    } catch (error) {
      console.error('Error loading projects:', error);
      toast({
        title: "오류",
        description: "프로젝트를 불러오는데 실패했습니다.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAvailableProjects();
  }, [userTeam]);

  const calculateProgress = () => {
    const allScores = Object.values(evaluationState.scores).flatMap(category => Object.values(category));
    const completedScores = allScores.filter(score => score > 0).length;
    const totalScores = allScores.length;
    return Math.round((completedScores / totalScores) * 100);
  };

  const updateScore = (category: string, criterion: string, value: number) => {
    setEvaluationState(prev => ({
      ...prev,
      scores: {
        ...prev.scores,
        [category]: {
          ...prev.scores[category as keyof typeof prev.scores],
          [criterion]: value
        }
      }
    }));
  };

  const updateFeedback = (field: string, value: string) => {
    setEvaluationState(prev => ({
      ...prev,
      feedback: {
        ...prev.feedback,
        [field]: value
      }
    }));
  };

  const calculateTotalScore = (scores: EvaluationState['scores']) => {
    const weights = {
      codeQuality: 0.25,
      functionality: 0.20,
      uiux: 0.20,
      technical: 0.15,
      testing: 0.10,
      documentation: 0.10
    };
    
    let totalScore = 0;
    Object.entries(weights).forEach(([category, weight]) => {
      const categoryScores = Object.values(scores[category as keyof typeof scores]);
      const categoryAvg = categoryScores.reduce((a, b) => a + b, 0) / categoryScores.length;
      totalScore += categoryAvg * weight * 20; // 100점 만점으로 변환
    });
    
    return Math.round(totalScore);
  };

  const handleSubmit = async () => {
    if (!selectedProject || !userTeam) return;

    // Validate all scores are filled
    const allScores = Object.values(evaluationState.scores).flatMap(category => Object.values(category));
    const hasEmptyScores = allScores.some(score => score === 0);
    
    if (hasEmptyScores) {
      toast({
        title: "평가 미완료",
        description: "모든 항목에 점수를 입력해주세요.",
        variant: "destructive"
      });
      return;
    }

    setSubmitting(true);
    
    try {
      const evaluation: InsertEvaluation = {
        evaluatorTeamId: userTeam.id,
        targetProjectId: selectedProject.id,
        scores: evaluationState.scores,
        feedback: evaluationState.feedback,
        specialRecognition: evaluationState.specialRecognition as any,
        isComplete: true
      };

      await addDoc(collection(db, 'evaluations'), {
        ...evaluation,
        totalScore: calculateTotalScore(evaluationState.scores),
        submittedAt: new Date()
      });

      toast({
        title: "평가 완료",
        description: "평가가 성공적으로 제출되었습니다.",
      });

      setLocation('/dashboard');
    } catch (error) {
      console.error('Error submitting evaluation:', error);
      toast({
        title: "제출 실패",
        description: "평가 제출 중 오류가 발생했습니다.",
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  const renderCodeQualitySection = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground mb-2">1️⃣ 코드 품질 및 구조 (25점)</h2>
        <p className="text-muted-foreground">코드의 가독성, 일관성, 모듈화, 에러 처리, 보안을 평가합니다.</p>
      </div>

      {[
        { key: 'readability', title: '코드 가독성 및 구조', desc: '코드가 명확하고 이해하기 쉽게 작성되었는가?' },
        { key: 'consistency', title: '코드 일관성 및 스타일', desc: '일관된 코딩 스타일이 유지되었는가?' },
        { key: 'modularity', title: '모듈화 및 재사용성', desc: '코드가 적절히 모듈화되어 있는가?' },
        { key: 'errorHandling', title: '에러 처리 및 예외 상황 대응', desc: '적절한 에러 핸들링이 구현되었는가?' },
        { key: 'security', title: '보안 고려사항', desc: '기본적인 보안 취약점이 고려되었는가?' }
      ].map(criterion => (
        <Card key={criterion.key} className="bg-muted/50">
          <CardContent className="p-6">
            <div className="flex justify-between items-start mb-4">
              <div className="flex-1">
                <h3 className="font-semibold text-foreground">{criterion.title}</h3>
                <p className="text-sm text-muted-foreground mt-1">{criterion.desc}</p>
              </div>
              <StarRating
                value={evaluationState.scores.codeQuality[criterion.key as keyof typeof evaluationState.scores.codeQuality]}
                onChange={(value) => updateScore('codeQuality', criterion.key, value)}
              />
            </div>
            <Textarea
              placeholder="구체적인 피드백을 입력해주세요..."
              rows={3}
              className="resize-none"
              data-testid={`textarea-${criterion.key}`}
            />
          </CardContent>
        </Card>
      ))}
    </div>
  );

  const renderFinalSection = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground mb-2">종합 피드백</h2>
        <p className="text-muted-foreground">전체적인 평가와 피드백을 작성해주세요.</p>
      </div>

      <Card className="bg-muted/50">
        <CardContent className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              가장 인상 깊었던 점
            </label>
            <Textarea
              value={evaluationState.feedback.strengths}
              onChange={(e) => updateFeedback('strengths', e.target.value)}
              placeholder="프로젝트의 강점을 작성해주세요..."
              rows={3}
              data-testid="textarea-strengths"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              개선이 필요한 부분
            </label>
            <Textarea
              value={evaluationState.feedback.improvements}
              onChange={(e) => updateFeedback('improvements', e.target.value)}
              placeholder="개선점을 작성해주세요..."
              rows={3}
              data-testid="textarea-improvements"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              추천하고 싶은 기술이나 접근 방법
            </label>
            <Textarea
              value={evaluationState.feedback.recommendations}
              onChange={(e) => updateFeedback('recommendations', e.target.value)}
              placeholder="추천사항을 작성해주세요..."
              rows={3}
              data-testid="textarea-recommendations"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              전체적인 평가 및 추가 의견
            </label>
            <Textarea
              value={evaluationState.feedback.overall}
              onChange={(e) => updateFeedback('overall', e.target.value)}
              placeholder="종합적인 평가를 작성해주세요..."
              rows={4}
              data-testid="textarea-overall"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  if (!selectedProject) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-evaluation-title">
            프로젝트 평가
          </h1>
          <p className="text-muted-foreground">평가할 프로젝트를 선택해주세요</p>
        </div>

        {projects.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-muted-foreground mb-4" data-testid="text-no-projects">
                평가 가능한 프로젝트가 없습니다.
              </p>
              <Button onClick={() => setLocation('/dashboard')} data-testid="button-back-dashboard">
                대시보드로 돌아가기
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <Card 
                key={project.id} 
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => setSelectedProject(project)}
                data-testid={`card-project-${project.id}`}
              >
                <CardContent className="p-6">
                  <h3 className="font-semibold text-foreground mb-2" data-testid={`text-project-name-${project.id}`}>
                    {project.name}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-3" data-testid={`text-project-description-${project.id}`}>
                    {project.description}
                  </p>
                  <div className="flex flex-wrap gap-1 mb-3">
                    {project.techStack.slice(0, 3).map((tech, index) => (
                      <span 
                        key={index}
                        className="px-2 py-1 bg-muted text-muted-foreground text-xs rounded"
                        data-testid={`badge-tech-${project.id}-${index}`}
                      >
                        {tech}
                      </span>
                    ))}
                    {project.techStack.length > 3 && (
                      <span className="px-2 py-1 bg-muted text-muted-foreground text-xs rounded">
                        +{project.techStack.length - 3}
                      </span>
                    )}
                  </div>
                  {project.githubUrl && (
                    <Button variant="outline" size="sm" className="w-full" data-testid={`button-github-${project.id}`}>
                      GitHub 보기
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Card>
        <CardHeader className="border-b border-border">
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-2xl" data-testid="text-evaluation-project-title">
                프로젝트 평가
              </CardTitle>
              <p className="text-muted-foreground mt-1" data-testid="text-evaluation-project-name">
                {selectedProject.name}
              </p>
            </div>
            <div className="text-right">
              <div className="text-sm text-muted-foreground">진행률</div>
              <div className="text-lg font-semibold text-foreground" data-testid="text-progress-percent">
                {calculateProgress()}%
              </div>
              <Progress value={calculateProgress()} className="w-20 mt-1" />
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6">
          {currentSection === 0 && renderCodeQualitySection()}
          {currentSection === 6 && renderFinalSection()}
          
          {/* Navigation */}
          <div className="flex justify-between pt-6 border-t border-border mt-8">
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setSelectedProject(null)}
                data-testid="button-back-projects"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                프로젝트 목록
              </Button>
              {currentSection > 0 && (
                <Button
                  variant="outline"
                  onClick={() => setCurrentSection(currentSection - 1)}
                  data-testid="button-prev-section"
                >
                  이전 섹션
                </Button>
              )}
            </div>
            
            <div className="flex gap-3">
              <Button
                variant="ghost"
                data-testid="button-save-draft"
              >
                <Save className="w-4 h-4 mr-2" />
                임시 저장
              </Button>
              {currentSection < 6 ? (
                <Button
                  onClick={() => setCurrentSection(currentSection + 1)}
                  data-testid="button-next-section"
                >
                  다음 섹션
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              ) : (
                <Button
                  onClick={handleSubmit}
                  disabled={submitting}
                  data-testid="button-submit-evaluation"
                >
                  {submitting ? '제출 중...' : '평가 제출'}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
