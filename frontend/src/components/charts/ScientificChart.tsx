import Plot from 'react-plotly.js'
import { Data, Layout } from 'plotly.js'

const DARK_THEME: Partial<Layout> = {
  paper_bgcolor: 'transparent',
  plot_bgcolor: 'rgba(17, 26, 21, 0.6)',
  font: { family: 'Sora, sans-serif', color: '#7dd8ab', size: 12 },
  xaxis: {
    gridcolor: 'rgba(35, 51, 36, 0.8)',
    zerolinecolor: 'rgba(38, 163, 105, 0.3)',
    tickfont: { color: '#4a7a5c', size: 11 },
    titlefont: { color: '#7dd8ab', size: 12 },
    linecolor: 'rgba(35, 51, 36, 0.8)',
  },
  yaxis: {
    gridcolor: 'rgba(35, 51, 36, 0.8)',
    zerolinecolor: 'rgba(38, 163, 105, 0.3)',
    tickfont: { color: '#4a7a5c', size: 11 },
    titlefont: { color: '#7dd8ab', size: 12 },
    linecolor: 'rgba(35, 51, 36, 0.8)',
  },
  legend: {
    bgcolor: 'rgba(17, 26, 21, 0.8)',
    bordercolor: 'rgba(35, 51, 36, 0.8)',
    borderwidth: 1,
    font: { color: '#7dd8ab', size: 11 },
  },
  margin: { t: 40, r: 20, b: 50, l: 60 },
  hoverlabel: {
    bgcolor: '#162019',
    bordercolor: '#26a369',
    font: { family: 'JetBrains Mono, monospace', color: '#b0eacb', size: 12 },
  },
}

const COLORS = {
  primary: '#26a369',
  accent: '#34bfa3',
  cyan: '#22d3ee',
  yellow: '#fbbf24',
  red: '#f87171',
  purple: '#a78bfa',
  orange: '#fb923c',
  pink: '#f472b6',
}

interface ChartProps {
  data: Data[]
  layout?: Partial<Layout>
  title?: string
  height?: number
  xLabel?: string
  yLabel?: string
}

export function ScientificChart({ data, layout = {}, title, height = 380, xLabel, yLabel }: ChartProps) {
  const mergedLayout: Partial<Layout> = {
    ...DARK_THEME,
    ...layout,
    title: title ? {
      text: title,
      font: { color: '#b0eacb', size: 14, family: 'Sora, sans-serif' },
      x: 0.02,
      xanchor: 'left',
    } : undefined,
    height,
    xaxis: {
      ...DARK_THEME.xaxis,
      ...(layout.xaxis || {}),
      title: xLabel ? { text: xLabel, font: { color: '#7dd8ab', size: 12 } } : undefined,
    },
    yaxis: {
      ...DARK_THEME.yaxis,
      ...(layout.yaxis || {}),
      title: yLabel ? { text: yLabel, font: { color: '#7dd8ab', size: 12 } } : undefined,
    },
  }

  return (
    <div className="w-full rounded-xl border border-dark-600 bg-dark-800/50 overflow-hidden">
      <Plot
        data={data}
        layout={mergedLayout}
        config={{
          displayModeBar: true,
          modeBarButtonsToRemove: ['lasso2d', 'select2d', 'autoScale2d'],
          displaylogo: false,
          responsive: true,
          toImageButtonOptions: {
            format: 'png',
            filename: 'biochem_chart',
            width: 1200,
            height: 700,
            scale: 2,
          },
        }}
        style={{ width: '100%' }}
        useResizeHandler
      />
    </div>
  )
}

// Re-export colors for use in pages
export { COLORS }
