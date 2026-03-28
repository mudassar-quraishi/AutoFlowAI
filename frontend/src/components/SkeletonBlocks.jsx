import React from 'react';

function Block({ className = '' }) {
  return <div className={`skeleton-block ${className}`} />;
}

export function AdminDashboardSkeleton() {
  return (
    <div className="relative z-10 flex min-h-screen text-[#e8f1ff]">
      <aside className="w-72 glass m-4 mr-0 p-6 flex flex-col gap-4">
        <Block className="h-9 w-40" />
        <Block className="h-11 w-full" />
        <Block className="h-11 w-full" />
        <Block className="h-11 w-full" />
      </aside>
      <main className="flex-1 p-8">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
          <Block className="h-28" />
          <Block className="h-28" />
          <Block className="h-28" />
          <Block className="h-28" />
        </div>
        <Block className="h-80" />
      </main>
    </div>
  );
}

export function EmployeeDashboardSkeleton() {
  return (
    <div className="relative z-10 min-h-screen text-[#dee5ff] p-4 md:p-8">
      <div className="max-w-7xl mx-auto flex flex-col gap-8">
        <Block className="h-24" />
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
          <div className="xl:col-span-8 flex flex-col gap-6">
            <Block className="h-64" />
            <Block className="h-72" />
          </div>
          <div className="xl:col-span-4 flex flex-col gap-6">
            <Block className="h-56" />
            <Block className="h-44" />
          </div>
        </div>
      </div>
    </div>
  );
}
