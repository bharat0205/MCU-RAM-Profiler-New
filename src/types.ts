export interface ModelInfo {
  id: string;
  name: string;
  size_kb: number;
  layers: number;
  params: number;
  task: string;
  complexity: 'HIGH' | 'MED' | 'LOW';
  type?: string;
  ram_kb?: number;
  target_min_ram?: number;
  file_path?: string;
}

export interface ProfileResult {
  arena_kb: number;
  status: 'PASS' | 'FAIL' | 'OPTIMAL';
  time_ms: number | null;
  std_dev: number | null;
}

export interface ProfileResponse {
  results: ProfileResult[];
  optimal_kb: number | null;
  min_kb: number | null;
  est_flash_kb: number;
  meta: any;
}

export interface LayerInfo {
  name: string;
  op_type: string;
  input_size_kb: number;
  output_size_kb: number;
  peak_kb: number;
  parameters?: Record<string, any>;
  shapes?: {
    input: number[];
    output: number[];
  };
}

export interface BoardInfo {
  name: string;
  chip: string;
  ram_kb: number;
  flash_kb: number;
  tier: 'ULTRA LOW-END' | 'LOW-END' | 'MID-RANGE' | 'HIGH-END';
  is_best_affordable?: boolean;
  is_most_efficient?: boolean;
  eligible?: boolean;
}

export interface LogEntry {
  type: 'cmd' | 'out' | 'err';
  text: string;
  timestamp: string;
}
