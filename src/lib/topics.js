import { Flame, Zap, Cpu, Landmark } from 'lucide-react'

// Icon and one-line description for each coverage pillar (keys match PILLARS
// in energy.js). Shared by the Home and About pages.
export const TOPICS = {
  'oil-gas': { icon: Flame, text: 'Supply, demand, prices, LNG and Western Canada.' },
  power: { icon: Zap, text: 'Load growth, turbines, grids and nuclear.' },
  'ai-infra': { icon: Cpu, text: 'Data centers and the power they need.' },
  capital: { icon: Landmark, text: 'Deals, project finance and policy across all three.' },
}
