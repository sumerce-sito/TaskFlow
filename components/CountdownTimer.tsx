import React, { useState, useEffect } from 'react';
import { Timer, Clock } from 'lucide-react';

interface CountdownTimerProps {
  targetDateStr?: string;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({ targetDateStr }) => {
  const [targetDate, setTargetDate] = useState<number>(() => {
    // Default to 24 hours from now if no date provided
    return targetDateStr ? new Date(targetDateStr).getTime() : new Date().getTime() + 86400000;
  });

  useEffect(() => {
    if (targetDateStr) {
      setTargetDate(new Date(targetDateStr).getTime());
    }
  }, [targetDateStr]);

  const [timeLeft, setTimeLeft] = useState(targetDate - new Date().getTime());

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const distance = targetDate - now;
      
      if (distance < 0) {
        clearInterval(interval);
        setTimeLeft(0);
      } else {
        setTimeLeft(distance);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [targetDate]);

  const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
  const hours = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

  // Helper component for time blocks
  const TimeBlock = ({ value, label, showSeparator = false }: { value: number, label: string, showSeparator?: boolean }) => (
    <div className="flex items-center">
        <div className="flex flex-col items-center">
            <div className="bg-[#0B0B0E] border border-primary/40 rounded-lg px-2 py-1 md:px-3 md:py-2 min-w-[40px] md:min-w-[50px] flex items-center justify-center shadow-[0_0_10px_rgba(109,40,217,0.15)] relative overflow-hidden group">
                {/* Glow effect */}
                <div className="absolute inset-0 bg-primary/10 rounded-lg opacity-50 group-hover:opacity-100 transition-opacity"></div>
                <span className="font-mono text-xl md:text-2xl font-bold text-white relative z-10">
                    {String(value).padStart(2, '0')}
                </span>
            </div>
            <span className="text-[9px] md:text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">{label}</span>
        </div>
        {showSeparator && (
            <div className="text-primary/60 font-bold text-xl mb-4 mx-1 md:mx-2 animate-pulse">:</div>
        )}
    </div>
  );

  return (
    <div className="flex items-center gap-2 md:gap-4 p-2 bg-surface/30 rounded-xl border border-border/50 backdrop-blur-sm">
        <div className="hidden md:flex flex-col items-end mr-2">
            <span className="text-xs font-bold text-accent uppercase tracking-wider">Tiempo</span>
            <span className="text-[10px] text-gray-500">Restante</span>
        </div>
        
        <div className="flex items-center">
            {days > 0 && <TimeBlock value={days} label="Días" showSeparator />}
            <TimeBlock value={hours} label="Hrs" showSeparator />
            <TimeBlock value={minutes} label="Min" showSeparator />
            <TimeBlock value={seconds} label="Seg" />
        </div>
    </div>
  );
};