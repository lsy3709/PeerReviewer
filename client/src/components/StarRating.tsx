import { useState } from 'react';
import { cn } from '@/lib/utils';

interface StarRatingProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const StarRating = ({ 
  value, 
  onChange, 
  disabled = false, 
  size = 'md',
  className 
}: StarRatingProps) => {
  const [hoverValue, setHoverValue] = useState(0);

  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  };

  const handleClick = (starValue: number) => {
    if (!disabled) {
      onChange(starValue);
    }
  };

  const handleMouseEnter = (starValue: number) => {
    if (!disabled) {
      setHoverValue(starValue);
    }
  };

  const handleMouseLeave = () => {
    setHoverValue(0);
  };

  return (
    <div 
      className={cn("inline-flex gap-1", className)}
      onMouseLeave={handleMouseLeave}
      data-testid="star-rating"
    >
      {[1, 2, 3, 4, 5].map((starValue) => {
        const isFilled = (hoverValue || value) >= starValue;
        
        return (
          <button
            key={starValue}
            type="button"
            onClick={() => handleClick(starValue)}
            onMouseEnter={() => handleMouseEnter(starValue)}
            disabled={disabled}
            className={cn(
              "transition-colors duration-200",
              sizeClasses[size],
              disabled ? "cursor-not-allowed" : "cursor-pointer hover:scale-110",
              isFilled ? "text-amber-500" : "text-gray-300"
            )}
            data-testid={`star-${starValue}`}
          >
            ★
          </button>
        );
      })}
    </div>
  );
};
