import React from 'react';

export default function EmptyState({ title, description, glyph = '◌', className = '' }) {
  return (
    <div className={`surface-highlight px-5 py-8 text-center ${className}`}>
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-xl text-cyan-100">
        {glyph}
      </div>
      <h4 className="text-base font-semibold text-[#e8f1ff]">{title}</h4>
      <p className="mt-1 text-sm text-[#9eb4d8]">{description}</p>
    </div>
  );
}
