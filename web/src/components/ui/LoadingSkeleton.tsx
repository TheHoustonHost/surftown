'use client';

import React, { ReactNode } from 'react';
import styles from './LoadingSkeleton.module.css';

interface LoadingSkeletonProps {
  variant?: 'card' | 'text' | 'avatar' | 'circle';
  width?: string;
  height?: string;
  count?: number;
}

export function LoadingSkeleton({ variant = 'card', width, height, count = 1 }: LoadingSkeletonProps) {
  const items = Array.from({ length: count }, (_, i) => i);
  return (
    <>
      {items.map(i => (
        <div
          key={i}
          className={`${styles.skeleton} ${styles[variant]}`}
          style={{ width, height }}
        />
      ))}
    </>
  );
}

export function PostSkeleton() {
  return (
    <div className={styles.postSkeleton}>
      <div className={styles.postHeader}>
        <div className={styles.avatarSkeleton} />
        <div className={styles.metaSkeleton}>
          <div className={styles.textSkeleton} style={{ width: '120px', height: '14px' }} />
          <div className={styles.textSkeleton} style={{ width: '80px', height: '12px' }} />
        </div>
      </div>
      <div className={styles.contentSkeleton}>
        <div className={styles.textSkeleton} style={{ width: '100%', height: '16px' }} />
        <div className={styles.textSkeleton} style={{ width: '85%', height: '16px' }} />
        <div className={styles.textSkeleton} style={{ width: '60%', height: '16px' }} />
      </div>
    </div>
  );
}
