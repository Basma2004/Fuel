'use client';

import React from 'react';
import { Settings } from 'lucide-react';
import { Card } from '@/components/ui';
import { useTranslation } from '@/components/providers/LanguageProvider';

export function SettingsView() {
  const { lang } = useTranslation();
  const isAr = lang === 'ar';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-ink">{isAr ? 'الإعدادات' : 'Settings'}</h2>
        <p className="mt-1 text-sm text-ink-muted">
          {isAr
            ? 'إدارة إعدادات لوحة مراقبة الوقود والتنبيهات والتقارير.'
            : 'Manage your fuel analytics dashboard, alert thresholds, and reporting preferences.'}
        </p>
      </div>

      <Card>
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-ocean-strong">
            <Settings className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-4 text-base font-semibold text-ink">
            {isAr ? 'مساحة الإعدادات جاهزة' : 'Settings Workspace Ready'}
          </h3>
          <p className="mt-1.5 max-w-md text-sm text-ink-muted">
            {isAr
              ? 'يمكنك إضافة إعدادات التنبيهات وأسعار الوقود وتفضيلات التقارير هنا في أي وقت.'
              : 'Your custom configuration options (fuel pricing, alert thresholds, notifications, and report preferences) can be added here whenever you are ready.'}
          </p>
        </div>
      </Card>
    </div>
  );
}
