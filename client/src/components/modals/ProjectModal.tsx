import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { InsertProject } from '@shared/schema';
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
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';

interface ProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProjectCreated?: () => void;
}

interface ProjectFormData {
  name: string;
  description: string;
  techStack: string[];
  githubUrl: string;
  demoUrl: string;
}

const TECH_STACK_OPTIONS = [
  'React', 'Vue.js', 'Angular', 'Svelte',
  'Node.js', 'Express', 'Next.js', 'Nuxt.js',
  'Python', 'Django', 'Flask', 'FastAPI',
  'Java', 'Spring', 'Spring Boot',
  'PHP', 'Laravel', 'Symfony',
  'MongoDB', 'MySQL', 'PostgreSQL', 'SQLite',
  'Firebase', 'AWS', 'Docker', 'Kubernetes',
  'TypeScript', 'JavaScript', 'HTML/CSS',
  'Tailwind CSS', 'Bootstrap', 'Material-UI'
];

export const ProjectModal = ({ open, onOpenChange, onProjectCreated }: ProjectModalProps) => {
  const { userTeam } = useAuth();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState<ProjectFormData>({
    name: '',
    description: '',
    techStack: [],
    githubUrl: '',
    demoUrl: ''
  });
  
  const [loading, setLoading] = useState(false);

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      techStack: [],
      githubUrl: '',
      demoUrl: ''
    });
  };

  const handleTechStackChange = (tech: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      techStack: checked 
        ? [...prev.techStack, tech]
        : prev.techStack.filter(t => t !== tech)
    }));
  };

  const validateForm = (): string | null => {
    if (!formData.name.trim()) return '프로젝트명을 입력해주세요.';
    if (!formData.description.trim()) return '프로젝트 설명을 입력해주세요.';
    if (formData.techStack.length === 0) return '최소 하나의 기술 스택을 선택해주세요.';
    if (!formData.githubUrl.trim()) return 'GitHub URL을 입력해주세요.';
    
    // URL validation
    try {
      new URL(formData.githubUrl);
      if (formData.demoUrl.trim()) {
        new URL(formData.demoUrl);
      }
    } catch {
      return '올바른 URL 형식을 입력해주세요.';
    }
    
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!userTeam) {
      toast({
        title: "오류",
        description: "팀 정보를 찾을 수 없습니다.",
        variant: "destructive"
      });
      return;
    }

    const validationError = validateForm();
    if (validationError) {
      toast({
        title: "입력 오류",
        description: validationError,
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    
    try {
      const projectData: InsertProject = {
        teamId: userTeam.id,
        name: formData.name.trim(),
        description: formData.description.trim(),
        techStack: formData.techStack,
        githubUrl: formData.githubUrl.trim(),
        demoUrl: formData.demoUrl.trim() || undefined,
        isActive: true
      };

      await addDoc(collection(db, 'projects'), {
        ...projectData,
        submittedAt: new Date()
      });

      toast({
        title: "프로젝트 등록 완료",
        description: "프로젝트가 성공적으로 등록되었습니다.",
      });

      resetForm();
      onOpenChange(false);
      onProjectCreated?.();
    } catch (error: any) {
      console.error('Project creation error:', error);
      toast({
        title: "등록 실패",
        description: error.message || "프로젝트 등록 중 오류가 발생했습니다.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog 
      open={open} 
      onOpenChange={(newOpen) => {
        if (!newOpen) resetForm();
        onOpenChange(newOpen);
      }}
    >
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle data-testid="text-project-modal-title">프로젝트 등록</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="projectName">프로젝트명 *</Label>
            <Input
              id="projectName"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="프로젝트 이름을 입력하세요"
              disabled={loading}
              data-testid="input-project-name"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="projectDescription">프로젝트 설명 *</Label>
            <Textarea
              id="projectDescription"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="프로젝트에 대한 상세한 설명을 입력하세요"
              rows={4}
              disabled={loading}
              data-testid="textarea-project-description"
            />
          </div>
          
          <div className="space-y-2">
            <Label>기술 스택 *</Label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-32 overflow-y-auto border rounded-md p-3">
              {TECH_STACK_OPTIONS.map((tech) => (
                <div key={tech} className="flex items-center space-x-2">
                  <Checkbox
                    id={`tech-${tech}`}
                    checked={formData.techStack.includes(tech)}
                    onCheckedChange={(checked) => handleTechStackChange(tech, !!checked)}
                    disabled={loading}
                    data-testid={`checkbox-tech-${tech.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                  />
                  <Label 
                    htmlFor={`tech-${tech}`}
                    className="text-sm font-normal cursor-pointer"
                  >
                    {tech}
                  </Label>
                </div>
              ))}
            </div>
            {formData.techStack.length > 0 && (
              <div className="text-sm text-muted-foreground">
                선택된 기술: {formData.techStack.join(', ')}
              </div>
            )}
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="githubUrl">GitHub URL *</Label>
            <Input
              id="githubUrl"
              type="url"
              value={formData.githubUrl}
              onChange={(e) => setFormData(prev => ({ ...prev, githubUrl: e.target.value }))}
              placeholder="https://github.com/username/repository"
              disabled={loading}
              data-testid="input-github-url"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="demoUrl">데모 URL (선택사항)</Label>
            <Input
              id="demoUrl"
              type="url"
              value={formData.demoUrl}
              onChange={(e) => setFormData(prev => ({ ...prev, demoUrl: e.target.value }))}
              placeholder="https://your-demo-site.com"
              disabled={loading}
              data-testid="input-demo-url"
            />
          </div>
          
          <div className="flex gap-3 pt-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              disabled={loading}
              className="flex-1"
              data-testid="button-cancel-project"
            >
              취소
            </Button>
            <Button 
              type="submit" 
              disabled={loading}
              className="flex-1"
              data-testid="button-create-project"
            >
              {loading ? '등록 중...' : '등록'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
