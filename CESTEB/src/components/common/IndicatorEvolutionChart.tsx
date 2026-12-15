import React from "react";

interface IndicatorEvolutionChartProps {
  barColor: string;
  dataPoints?: number[];
  textAlternative?: string;
  className?: string;
}

export const IndicatorEvolutionChart: React.FC<IndicatorEvolutionChartProps> = ({
  barColor,
  dataPoints = [38, 48, 44, 58, 52, 65, 62, 70, 68, 76, 73, 80, 77, 85],
  textAlternative = "Alternativa textual: tendência ascendente, de 36 para 91 pontos, com oscilações intermediárias.",
  className = "",
}) => {
  const maxVal = Math.max(...dataPoints, 100);

  return (
    <div className={`bg-white border border-gov-border shadow-sm p-5 space-y-4 ${className}`}>
      <h3 className="font-heading font-bold text-sm text-gov-background-dark">
        Evolução do indicador
      </h3>

      <div
        className="h-32 flex items-end justify-between gap-1.5 pt-4 pb-1 border-b border-gov-gray-10"
        role="img"
        aria-label={textAlternative}
      >
        {dataPoints.map((val, idx) => {
          const heightPercent = Math.round((val / maxVal) * 100);
          return (
            <div
              key={idx}
              className="flex-1 flex flex-col items-center justify-end h-full group relative"
            >
              <div
                style={{
                  height: `${heightPercent}%`,
                  backgroundColor: barColor,
                }}
                className="w-full opacity-90 group-hover:opacity-100 transition-all rounded-none"
              />
              <div className="absolute -top-7 hidden group-hover:flex px-1.5 py-0.5 bg-gov-background-dark text-white text-[10px] font-mono shadow-md whitespace-nowrap z-10 pointer-events-none">
                {val} pts
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-gov-text-muted leading-relaxed font-normal">
        {textAlternative}
      </p>
    </div>
  );
};

export default IndicatorEvolutionChart;
