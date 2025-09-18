import { useEffect, useRef } from 'react';

interface RadarChartProps {
  data: {
    labels: string[];
    values: number[];
  };
  className?: string;
}

export const RadarChart = ({ data, className }: RadarChartProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Chart configuration
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 60;
    const maxValue = 5;
    const angleStep = (2 * Math.PI) / data.labels.length;

    // Colors
    const gridColor = '#e2e8f0';
    const dataColor = 'hsl(221.2 83.2% 53.3%)';
    const fillColor = 'hsla(221.2, 83.2%, 53.3%, 0.2)';
    const textColor = '#64748b';

    // Draw grid lines
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;

    // Draw concentric circles
    for (let i = 1; i <= maxValue; i++) {
      const currentRadius = (radius / maxValue) * i;
      ctx.beginPath();
      ctx.arc(centerX, centerY, currentRadius, 0, 2 * Math.PI);
      ctx.stroke();
    }

    // Draw axes
    data.labels.forEach((_, index) => {
      const angle = index * angleStep - Math.PI / 2;
      const x = centerX + Math.cos(angle) * radius;
      const y = centerY + Math.sin(angle) * radius;

      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(x, y);
      ctx.stroke();
    });

    // Draw data area
    if (data.values.length > 0) {
      ctx.fillStyle = fillColor;
      ctx.strokeStyle = dataColor;
      ctx.lineWidth = 2;

      ctx.beginPath();
      data.values.forEach((value, index) => {
        const angle = index * angleStep - Math.PI / 2;
        const distance = (value / maxValue) * radius;
        const x = centerX + Math.cos(angle) * distance;
        const y = centerY + Math.sin(angle) * distance;

        if (index === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Draw data points
      ctx.fillStyle = dataColor;
      data.values.forEach((value, index) => {
        const angle = index * angleStep - Math.PI / 2;
        const distance = (value / maxValue) * radius;
        const x = centerX + Math.cos(angle) * distance;
        const y = centerY + Math.sin(angle) * distance;

        ctx.beginPath();
        ctx.arc(x, y, 4, 0, 2 * Math.PI);
        ctx.fill();
      });
    }

    // Draw labels
    ctx.fillStyle = textColor;
    ctx.font = '12px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    data.labels.forEach((label, index) => {
      const angle = index * angleStep - Math.PI / 2;
      const labelDistance = radius + 30;
      const x = centerX + Math.cos(angle) * labelDistance;
      const y = centerY + Math.sin(angle) * labelDistance;

      // Adjust text alignment based on position
      if (x < centerX - 10) {
        ctx.textAlign = 'right';
      } else if (x > centerX + 10) {
        ctx.textAlign = 'left';
      } else {
        ctx.textAlign = 'center';
      }

      ctx.fillText(label, x, y);
    });

    // Draw scale labels
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '10px Inter, sans-serif';
    ctx.fillStyle = textColor;

    for (let i = 1; i <= maxValue; i++) {
      const currentRadius = (radius / maxValue) * i;
      const x = centerX + 5;
      const y = centerY - currentRadius;
      ctx.fillText(i.toString(), x, y);
    }
  }, [data]);

  return (
    <div className={className} data-testid="radar-chart">
      <canvas
        ref={canvasRef}
        width={400}
        height={300}
        className="w-full h-auto"
      />
    </div>
  );
};
