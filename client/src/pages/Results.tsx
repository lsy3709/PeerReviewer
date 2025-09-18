import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Project, Evaluation } from '@shared/schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RadarChart } from '@/components/charts/RadarChart';
import { Progress } from '@/components/ui/progress';
import { useLocation } from 'wouter';
import { ArrowLeft, TrendingUp, Award, Target } from 'lucide-react';

interface ProjectResults {
  project: Project;
  evaluations: Evaluation[];
  averageScore: number;
  categoryAverages: {
    codeQuality: number;
    functionality: number;
    uiux: number;
    technical: number;
    testing: number;
    documentation: number;
  };
  strengths: string[];
  improvements: string[];
}

export const Results = () => {
  const { userTeam } = useAuth();
  const [, setLocation] = useLocation();
  const [results, setResults] = useState<ProjectResults[]>([]);
  const [selectedProject, setSelectedProject] = useState<ProjectResults | null>(null);
  const [loading, setLoading] = useState(true);

  const loadResults = async () => {
    if (!userTeam) return;

    try {
      // Get team's projects
      const projectsQuery = query(
        collection(db, 'projects'),
        where('teamId', '==', userTeam.id),
        where('isActive', '==', true)
      );
      
      const projectsSnapshot = await getDocs(projectsQuery);
      const projects = projectsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Project[];

      const resultsData: ProjectResults[] = [];

      for (const project of projects) {
        // Get evaluations for this project
        const evaluationsQuery = query(
          collection(db, 'evaluations'),
          where('targetProjectId', '==', project.id),
          where('isComplete', '==', true)
        );

        const evaluationsSnapshot = await getDocs(evaluationsQuery);
        const evaluations = evaluationsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Evaluation[];

        if (evaluations.length > 0) {
          // Calculate averages
          const totalScore = evaluations.reduce((sum, evaluation) => sum + evaluation.totalScore, 0);
          const averageScore = totalScore / evaluations.length;

          // Calculate category averages
          const categoryTotals = {
            codeQuality: 0,
            functionality: 0,
            uiux: 0,
            technical: 0,
            testing: 0,
            documentation: 0
          };

          evaluations.forEach(evaluation => {
            Object.entries(evaluation.scores).forEach(([category, scores]) => {
              const categoryScores = Object.values(scores);
              const categoryAvg = categoryScores.reduce((a: number, b: number) => a + b, 0) / categoryScores.length;
              categoryTotals[category as keyof typeof categoryTotals] += categoryAvg;
            });
          });

          const categoryAverages = Object.fromEntries(
            Object.entries(categoryTotals).map(([key, total]) => [key, total / evaluations.length])
          ) as ProjectResults['categoryAverages'];

          // Extract common strengths and improvements
          const allStrengths = evaluations.map(e => e.feedback.strengths).filter(s => s.trim());
          const allImprovements = evaluations.map(e => e.feedback.improvements).filter(s => s.trim());

          resultsData.push({
            project,
            evaluations,
            averageScore,
            categoryAverages,
            strengths: allStrengths.slice(0, 5), // Top 5 strengths
            improvements: allImprovements.slice(0, 5) // Top 5 improvements
          });
        }
      }

      setResults(resultsData);
      if (resultsData.length > 0) {
        setSelectedProject(resultsData[0]);
      }
    } catch (error) {
      console.error('Error loading results:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResults();
  }, [userTeam]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card>
          <CardContent className="p-8 text-center">
            <TrendingUp className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-foreground mb-2" data-testid="text-no-results">
              아직 평가 결과가 없습니다
            </h2>
            <p className="text-muted-foreground mb-4">
              다른 팀들이 프로젝트를 평가하면 결과를 확인할 수 있습니다.
            </p>
            <Button onClick={() => setLocation('/dashboard')} data-testid="button-back-dashboard">
              대시보드로 돌아가기
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const overallStats = {
    totalEvaluations: results.reduce((sum, r) => sum + r.evaluations.length, 0),
    averageScore: results.reduce((sum, r) => sum + r.averageScore, 0) / results.length,
    bestProject: results.reduce((best, current) => 
      current.averageScore > best.averageScore ? current : best
    )
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-results-title">
            평가 결과
          </h1>
          <p className="text-muted-foreground" data-testid="text-results-subtitle">
            {selectedProject?.project.name} 프로젝트의 평가 결과입니다
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => setLocation('/dashboard')}
          data-testid="button-back-dashboard"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          대시보드로 돌아가기
        </Button>
      </div>

      {/* Project Selection */}
      {results.length > 1 && (
        <Card className="mb-8">
          <CardHeader>
            <CardTitle data-testid="text-project-selection-title">프로젝트 선택</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              {results.map((result) => (
                <Button
                  key={result.project.id}
                  variant={selectedProject?.project.id === result.project.id ? "default" : "outline"}
                  onClick={() => setSelectedProject(result)}
                  className="h-auto p-4 text-left justify-start"
                  data-testid={`button-select-project-${result.project.id}`}
                >
                  <div>
                    <div className="font-medium">{result.project.name}</div>
                    <div className="text-sm opacity-70">
                      {result.evaluations.length}개 평가 • 평균 {(result.averageScore / 20).toFixed(1)}점
                    </div>
                  </div>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {selectedProject && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card data-testid="card-total-score">
              <CardContent className="p-6 text-center">
                <div className="flex items-center justify-center mb-2">
                  <Award className="w-8 h-8 text-primary mr-2" />
                  <div className="text-3xl font-bold text-primary">
                    {(selectedProject.averageScore / 20).toFixed(1)}
                  </div>
                </div>
                <div className="text-muted-foreground">종합 점수</div>
                <div className="text-sm text-muted-foreground mt-1">
                  {selectedProject.evaluations.length}개 평가 평균
                </div>
              </CardContent>
            </Card>
            
            <Card data-testid="card-completion-rate">
              <CardContent className="p-6 text-center">
                <div className="flex items-center justify-center mb-2">
                  <Target className="w-8 h-8 text-secondary mr-2" />
                  <div className="text-3xl font-bold text-secondary">
                    {Math.round(selectedProject.averageScore)}%
                  </div>
                </div>
                <div className="text-muted-foreground">완성도</div>
                <div className="text-sm text-muted-foreground mt-1">100점 기준</div>
              </CardContent>
            </Card>
            
            <Card data-testid="card-ranking">
              <CardContent className="p-6 text-center">
                <div className="flex items-center justify-center mb-2">
                  <TrendingUp className="w-8 h-8 text-accent mr-2" />
                  <div className="text-3xl font-bold text-accent">
                    #{results.findIndex(r => r.project.id === selectedProject.project.id) + 1}
                  </div>
                </div>
                <div className="text-muted-foreground">팀 내 순위</div>
                <div className="text-sm text-muted-foreground mt-1">
                  {results.length}개 프로젝트 중
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Results Grid */}
          <div className="grid lg:grid-cols-2 gap-8 mb-8">
            {/* Radar Chart */}
            <Card data-testid="card-radar-chart">
              <CardHeader>
                <CardTitle>영역별 점수</CardTitle>
              </CardHeader>
              <CardContent>
                <RadarChart 
                  data={{
                    labels: ['코드 품질', '기능성', 'UI/UX', '기술 구현', '테스트', '문서화'],
                    values: [
                      selectedProject.categoryAverages.codeQuality,
                      selectedProject.categoryAverages.functionality,
                      selectedProject.categoryAverages.uiux,
                      selectedProject.categoryAverages.technical,
                      selectedProject.categoryAverages.testing,
                      selectedProject.categoryAverages.documentation
                    ]
                  }}
                />
              </CardContent>
            </Card>

            {/* Detailed Scores */}
            <Card data-testid="card-detailed-scores">
              <CardHeader>
                <CardTitle>세부 점수</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {Object.entries(selectedProject.categoryAverages).map(([category, score], index) => {
                  const categoryNames = {
                    codeQuality: '코드 품질 및 구조',
                    functionality: '기능성 및 완성도',
                    uiux: 'UI/UX 설계',
                    technical: '기술적 구현',
                    testing: '테스트 및 품질 보증',
                    documentation: '문서화 및 협업'
                  };

                  return (
                    <div key={category} className="flex justify-between items-center" data-testid={`score-${category}`}>
                      <span className="text-foreground">
                        {categoryNames[category as keyof typeof categoryNames]}
                      </span>
                      <div className="flex items-center gap-3">
                        <Progress value={(score / 5) * 100} className="w-20" />
                        <span className="font-semibold text-foreground w-8 text-right">
                          {score.toFixed(1)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          {/* Feedback Section */}
          <Card data-testid="card-feedback">
            <CardHeader>
              <CardTitle>피드백 요약</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-8">
                <div>
                  <h4 className="font-semibold text-foreground mb-3 text-secondary flex items-center">
                    <Award className="w-4 h-4 mr-2" />
                    강점
                  </h4>
                  {selectedProject.strengths.length > 0 ? (
                    <ul className="space-y-2 text-muted-foreground">
                      {selectedProject.strengths.slice(0, 3).map((strength, index) => (
                        <li key={index} data-testid={`strength-${index}`}>
                          • {strength}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted-foreground" data-testid="text-no-strengths">
                      아직 강점 피드백이 없습니다.
                    </p>
                  )}
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-3 text-accent flex items-center">
                    <Target className="w-4 h-4 mr-2" />
                    개선점
                  </h4>
                  {selectedProject.improvements.length > 0 ? (
                    <ul className="space-y-2 text-muted-foreground">
                      {selectedProject.improvements.slice(0, 3).map((improvement, index) => (
                        <li key={index} data-testid={`improvement-${index}`}>
                          • {improvement}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted-foreground" data-testid="text-no-improvements">
                      아직 개선점 피드백이 없습니다.
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};
