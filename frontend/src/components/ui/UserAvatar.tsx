import React from 'react';
import { getAvatarById } from '../../lib/avatarHelper';
import { cn } from '../../lib/utils';

interface UserAvatarProps {
  avatarId?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showStatusDot?: boolean;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  avatarId,
  name = 'Aspirant',
  size = 'md',
  className,
  showStatusDot = false
}) => {
  const avatar = getAvatarById(avatarId);

  const sizeClasses = {
    xs: 'h-7 w-7 text-sm',
    sm: 'h-9 w-9 text-base',
    md: 'h-10 w-10 text-lg',
    lg: 'h-16 w-16 text-2xl',
    xl: 'h-20 w-20 text-3xl'
  };

  const dotSizeClasses = {
    xs: 'h-2 w-2',
    sm: 'h-2.5 w-2.5',
    md: 'h-3 w-3',
    lg: 'h-4 w-4',
    xl: 'h-5 w-5'
  };

  return (
    <div className={cn('relative inline-flex items-center justify-center shrink-0', className)}>
      <div
        className={cn(
          'rounded-full flex items-center justify-center bg-gradient-to-br shadow-inner select-none font-bold',
          avatar.bgGradient,
          avatar.textColor,
          sizeClasses[size]
        )}
      >
        <span>{avatar.icon}</span>
      </div>

      {showStatusDot && (
        <span
          className={cn(
            'absolute bottom-0 right-0 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900',
            dotSizeClasses[size]
          )}
        />
      )}
    </div>
  );
};
