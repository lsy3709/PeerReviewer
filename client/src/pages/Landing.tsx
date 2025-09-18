import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { AuthModal } from '@/components/modals/AuthModal';
import { useAuth } from '@/contexts/AuthContext';
import { useLocation } from 'wouter';
import { CheckCircle, BarChart3, Users } from 'lucide-react';

export const Landing = () => {
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [, setLocation] = useLocation();
  const { currentUser } = useAuth();

  const handleGetStarted = () => {
    if (currentUser) {
      setLocation('/dashboard');
    } else {
      setShowAuthModal(true);
    }
  };

  const handleLogin = () => {
    if (currentUser) {
      setLocation('/dashboard');
    } else {
      setShowAuthModal(true);
    }
  };

  const features = [
    {
      icon: CheckCircle,
      title: '체계적인 평가',
      description: '코드 품질, 기능성, UI/UX, 기술 구현, 테스트, 문서화까지 종합적으로 평가'
    },
    {
      icon: BarChart3,
      title: '실시간 분석',
      description: '레이더 차트와 상세 통계로 평가 결과를 시각적으로 분석'
    },
    {
      icon: Users,
      title: '협업 중심',
      description: '팀 기반 평가 시스템으로 건설적인 피드백과 상호 학습 촉진'
    }
  ];

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary to-chart-2 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center">
            <h1 className="text-5xl font-bold mb-6" data-testid="text-hero-title">
              TeamEval
            </h1>
            <p className="text-xl mb-8 max-w-3xl mx-auto leading-relaxed" data-testid="text-hero-subtitle">
              체계적이고 공정한 팀별 프로젝트 상호 평가 플랫폼
            </p>
            <p className="text-lg mb-10 max-w-2xl mx-auto opacity-90" data-testid="text-hero-description">
              코드 품질부터 UI/UX까지, 6개 영역 26개 항목의 상세한 평가 시스템으로 건설적인 피드백을 주고받으세요
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                onClick={handleGetStarted}
                className="bg-white text-primary hover:bg-gray-50 px-8 py-3 text-lg font-semibold"
                data-testid="button-get-started"
              >
                팀 등록하기
              </Button>
              <Button
                variant="outline"
                onClick={handleLogin}
                className="border-2 border-white text-white bg-transparent hover:bg-white hover:text-primary px-8 py-3 text-lg font-semibold transition-colors"
                data-testid="button-login"
              >
                로그인
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12 text-foreground" data-testid="text-features-title">
            주요 기능
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="text-center" data-testid={`card-feature-${index}`}>
                <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <feature.icon className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-2" data-testid={`text-feature-title-${index}`}>
                  {feature.title}
                </h3>
                <p className="text-muted-foreground" data-testid={`text-feature-description-${index}`}>
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <AuthModal 
        open={showAuthModal} 
        onOpenChange={setShowAuthModal}
      />
    </div>
  );
};
