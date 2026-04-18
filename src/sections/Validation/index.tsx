import React, { useState, useEffect } from 'react';
import { useApp } from '@/src/AppContext';
import { api } from '@/src/api/client';
import { 
  Shield, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Cpu, 
  RefreshCw, 
  Zap, 
  ChevronDown,
  Activity,
  Search,
  Check
} from 'lucide-react';

const COLORS = {
  background: '#0a0d0f',
  surface: '#0f1318',
  raised: '#161c22',
  borderSubtle: '#1e2730',
  borderStrong: '#253040',
  accentTeal: '#00e5a0',
  accentDim: 'rgba(0,229,160,0.12)',
  blue: '#3b8fd4',
  amber: '#e3a84a',
  dangerRed: '#e05555',
  textPrimary: '#c8d8e8',
  textSecondary: '#6a8099',
  textMuted: '#3d5268',
};

const FONTS = {
  data: 'JetBrains Mono, monospace',
  ui: 'IBM Plex Sans, sans-serif',
};

export const ValidationSection = () => {
  const { 
    selectedBoard, 
    activeModel, 
    profileResults, 
    validationResult, 
    isRunning, 
    setValidationResult, 
    setIsRunning 
  } = useApp();

  const [hwPort, setHwPort] = useState(null);
  const [hwPorts, setHwPorts] = useState([]);
  const [hwConnected, setHwConnected] = useState(false);
  const [hwConnecting, setHwConnecting] = useState(false);
  const [hwInfo, setHwInfo] = useState(null);
  const [hwError, setHwError] = useState(null);
  const [validationMode, setValidationMode] = useState('software');
  const [hwSweep, setHwSweep] = useState(null);
  const [scanningPorts, setScanningPorts] = useState(false);

  useEffect(() => {
    scanPorts();
  }, []);

  const scanPorts = async () => {
    setScanningPorts(true);
    setHwError(null);
    try {
      const res = await api.getHardwarePorts();
      const data = res.data;
      if (data.error) {
        setHwError(data.error);
      } else {
        setHwPorts(data.ports || []);
        if (data.esp32_count === 0) {
          setHwError("No ESP32 boards detected. Connect via USB and try again.");
        }
      }
    } catch (err: any) {
      setHwError("Failed to scan ports: " + (err.response?.data?.error || err.message));
    } finally {
      setScanningPorts(false);
    }
  };

  const connectHardware = async () => {
    setHwConnecting(true);
    setHwError(null);
    try {
      const res = await api.connectHardware(hwPort);
      const data = res.data;
      if (data.connected) {
        setHwConnected(true);
        setHwInfo(data.info);
      } else {
        setHwError(data.error || "Connection failed");
        setHwConnected(false);
      }
    } catch (err: any) {
      setHwError("Connection error: " + (err.response?.data?.error || err.message));
      setHwConnected(false);
    } finally {
      setHwConnecting(false);
    }
  };

  const runValidation = async () => {
    if (!activeModel || !selectedBoard) return;
    
    setIsRunning('validating');
    setHwError(null);
    setHwSweep(null);

    const endpoint = validationMode === 'software' ? '/api/validate' : '/api/validate/hardware';
    const body = {
      board: selectedBoard,
      port: hwPort,
      arena_sizes: profileResults?.results?.map(r => r.arena_kb) || [32, 64, 128],
      iterations: 10
    };

    try {
      const res = validationMode === 'software' 
        ? await api.validateSoftware(body) 
        : await api.validateHardware(body);
      const data = res.data;
      if (data.error) {
        setHwError(data.error);
      } else {
        setValidationResult(data);
        if (data.sweep_results) {
          setHwSweep(data.sweep_results);
        }
      }
    } catch (err: any) {
      setHwError("Validation failed: " + (err.response?.data?.error || err.message));
    } finally {
      setIsRunning(false);
    }
  };

  if (!selectedBoard) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: COLORS.textSecondary, fontFamily: FONTS.ui }}>
        <Cpu size={48} style={{ marginBottom: 16, opacity: 0.3 }} />
        <p>Select a board from Hardware Compatibility to begin validation</p>
      </div>
    );
  }

  if (!activeModel) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: COLORS.textSecondary, fontFamily: FONTS.ui }}>
        <Shield size={48} style={{ marginBottom: 16, opacity: 0.3 }} />
        <p>Load a model first before running validation</p>
      </div>
    );
  }

  const status = validationResult?.overall_status || 'PENDING';
  const statusColor = status === 'PASSED' ? COLORS.accentTeal : status === 'FAILED' ? COLORS.dangerRed : COLORS.textMuted;

  return (
    <div style={{ padding: 24, backgroundColor: COLORS.background, color: COLORS.textPrimary, fontFamily: FONTS.ui, minHeight: '100%' }}>
      {/* SECTION HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 600, margin: 0 }}>Model Validation Report</h1>
          <div style={{ fontFamily: FONTS.data, fontSize: 11, color: COLORS.textMuted, marginTop: 4, textTransform: 'uppercase' }}>
            INTEGRITY CHECK FOR {activeModel.name}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontFamily: FONTS.data, fontSize: 10, color: COLORS.textMuted, marginBottom: 4 }}>OVERALL STATUS:</div>
          <div style={{ 
            padding: '8px 16px', 
            borderRadius: 4, 
            backgroundColor: `${statusColor}15`, 
            border: `1px solid ${statusColor}40`,
            color: statusColor,
            fontSize: 18,
            fontWeight: 700,
            fontFamily: FONTS.data
          }}>
            {status}
          </div>
        </div>
      </div>

      {/* HARDWARE CONNECTION BANNER */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        padding: '12px 16px', 
        backgroundColor: 'rgba(0,229,160,0.04)', 
        border: `1px solid rgba(0,229,160,0.12)`,
        borderRadius: 8,
        marginBottom: 24
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ 
            width: 8, 
            height: 8, 
            borderRadius: '50%', 
            backgroundColor: hwConnected ? COLORS.accentTeal : hwConnecting ? COLORS.amber : hwError ? COLORS.dangerRed : COLORS.textMuted,
            boxShadow: hwConnected ? `0 0 10px ${COLORS.accentTeal}` : 'none',
            animation: hwConnected ? 'pulse 2s infinite' : 'none'
          }} />
          <style>{`
            @keyframes pulse {
              0% { transform: scale(1); opacity: 1; }
              50% { transform: scale(1.5); opacity: 0.5; }
              100% { transform: scale(1); opacity: 1; }
            }
          `}</style>
          <div style={{ fontFamily: FONTS.data, fontSize: 11, color: COLORS.textPrimary }}>
            {hwConnecting ? "HARDWARE_LINK: CONNECTING..." : 
             hwConnected ? `HARDWARE_LINK: ${hwInfo?.port || hwPort}  ESP32 v${hwInfo?.version || '1.0'}  HEAP: ${hwInfo?.heap || '??'}KB` :
             hwError ? "HARDWARE_LINK: CONNECTION_FAILED" : "HARDWARE_LINK: UNCHECKED"}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <select 
            value={hwPort || ''} 
            onChange={(e) => setHwPort(e.target.value)}
            style={{ 
              backgroundColor: COLORS.surface, 
              border: `1px solid ${COLORS.borderSubtle}`, 
              color: COLORS.textPrimary,
              padding: '4px 8px',
              borderRadius: 4,
              fontSize: 12,
              fontFamily: FONTS.data
            }}
          >
            <option value="">Auto-detect port</option>
            {hwPorts.map(p => (
              <option key={p.path} value={p.path}>{p.path} {p.is_esp32 ? '(ESP32)' : ''}</option>
            ))}
          </select>
          <button 
            onClick={scanPorts}
            disabled={scanningPorts}
            style={{ 
              backgroundColor: 'transparent', 
              border: `1px solid ${COLORS.textMuted}`, 
              color: COLORS.textSecondary,
              padding: '4px 12px',
              borderRadius: 4,
              fontSize: 11,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            <RefreshCw size={12} className={scanningPorts ? 'animate-spin' : ''} />
            SCAN_PORTS
          </button>
          <button 
            onClick={connectHardware}
            disabled={hwConnecting || hwConnected}
            style={{ 
              backgroundColor: hwConnected ? 'transparent' : COLORS.accentTeal, 
              border: `1px solid ${hwConnected ? COLORS.borderSubtle : COLORS.accentTeal}`, 
              color: hwConnected ? COLORS.textMuted : COLORS.background,
              padding: '4px 12px',
              borderRadius: 4,
              fontSize: 11,
              fontWeight: 600,
              cursor: hwConnected ? 'default' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            {hwConnected ? <Check size={12} /> : <Zap size={12} />}
            {hwConnected ? 'CONNECTED' : 'CONNECT'}
          </button>
        </div>
      </div>
      {hwError && (
        <div style={{ color: COLORS.dangerRed, fontSize: 11, marginTop: -16, marginBottom: 16, fontFamily: FONTS.data, paddingLeft: 16 }}>
          {hwError}
        </div>
      )}

      {/* VALIDATION MODE TOGGLE */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontFamily: FONTS.data, fontSize: 9, color: COLORS.textMuted, marginBottom: 8 }}>VALIDATION_MODE:</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button 
            onClick={() => setValidationMode('software')}
            style={{ 
              padding: '8px 16px', 
              borderRadius: 20, 
              fontSize: 11, 
              fontWeight: 600,
              fontFamily: FONTS.data,
              cursor: 'pointer',
              backgroundColor: validationMode === 'software' ? COLORS.accentDim : COLORS.surface,
              border: `1px solid ${validationMode === 'software' ? COLORS.accentTeal : COLORS.borderSubtle}`,
              color: validationMode === 'software' ? COLORS.accentTeal : COLORS.textSecondary,
              transition: 'all 0.2s'
            }}
          >
            SOFTWARE ONLY
          </button>
          <button 
            onClick={() => setValidationMode('hardware')}
            style={{ 
              padding: '8px 16px', 
              borderRadius: 20, 
              fontSize: 11, 
              fontWeight: 600,
              fontFamily: FONTS.data,
              cursor: 'pointer',
              backgroundColor: validationMode === 'hardware' ? COLORS.accentDim : COLORS.surface,
              border: `1px solid ${validationMode === 'hardware' ? COLORS.accentTeal : COLORS.borderSubtle}`,
              color: validationMode === 'hardware' ? COLORS.accentTeal : COLORS.textSecondary,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.2s'
            }}
          >
            HARDWARE MEASURE
            {validationMode === 'hardware' && !hwConnected && <AlertTriangle size={12} color={COLORS.amber} />}
          </button>
        </div>
      </div>

      {/* RUN BUTTON */}
      <button 
        onClick={runValidation}
        disabled={!!isRunning || (validationMode === 'hardware' && !hwConnected)}
        style={{ 
          width: '100%', 
          padding: '14px', 
          backgroundColor: isRunning ? COLORS.raised : COLORS.accentTeal, 
          color: isRunning ? COLORS.textMuted : COLORS.background,
          border: 'none',
          borderRadius: 8,
          fontSize: 14,
          fontWeight: 700,
          cursor: isRunning ? 'not-allowed' : 'pointer',
          marginBottom: 32,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8
        }}
      >
        {isRunning ? <RefreshCw size={18} className="animate-spin" /> : <Activity size={18} />}
        {isRunning ? 'RUNNING VALIDATION...' : 'Run Validation'}
      </button>

      {/* FOUR CHECK CARDS */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 32 }}>
        {(validationResult?.checks || [
          { id: 'V01', name: 'Tensor Integrity', status: 'PENDING', detail: 'Verifying model structure and tensor allocation...' },
          { id: 'V02', name: 'Operator Support', status: 'PENDING', detail: 'Checking against TFLM supported kernels...' },
          { id: 'V03', name: 'Memory Bounds', status: 'PENDING', detail: 'Estimating RAM/Flash requirements for target board...' },
          { id: 'V04', name: 'Accuracy Regression', status: 'PENDING', detail: 'Running reference inference to detect quantization drift...' }
        ]).map(check => (
          <div key={check.id} style={{ 
            backgroundColor: COLORS.surface, 
            border: `1px solid ${COLORS.borderSubtle}`, 
            borderRadius: 8, 
            padding: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 16
          }}>
            {check.status === 'PASS' ? <CheckCircle2 color={COLORS.accentTeal} /> : 
             check.status === 'FAIL' ? <XCircle color={COLORS.dangerRed} /> : 
             <div style={{ width: 24, height: 24, borderRadius: '50%', border: `2px solid ${COLORS.textMuted}` }} />}
            
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: FONTS.data, fontWeight: 700, fontSize: 14 }}>{check.name}</div>
              <div style={{ fontSize: 12, color: COLORS.textSecondary, marginTop: 2 }}>{check.detail}</div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: FONTS.data, fontSize: 10, color: COLORS.textMuted, marginBottom: 4 }}>{check.id}</div>
              {check.status !== 'PENDING' && (
                <div style={{ 
                  fontSize: 10, 
                  fontWeight: 800, 
                  padding: '2px 8px', 
                  borderRadius: 4, 
                  backgroundColor: check.status === 'PASS' ? `${COLORS.accentTeal}20` : `${COLORS.dangerRed}20`,
                  color: check.status === 'PASS' ? COLORS.accentTeal : COLORS.dangerRed
                }}>
                  {check.status}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* VALIDATION SUMMARY CARD */}
      {validationResult && (
        <div style={{ 
          backgroundColor: 'rgba(227,168,74,0.05)', 
          borderLeft: `2px solid ${COLORS.amber}`, 
          padding: 16, 
          borderRadius: '0 8px 8px 0',
          marginBottom: 32
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <AlertTriangle size={14} color={COLORS.amber} />
            <span style={{ fontFamily: FONTS.data, fontSize: 11, fontWeight: 700, color: COLORS.amber }}>VALIDATION SUMMARY</span>
          </div>
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: COLORS.textPrimary }}>
            {validationResult.summary}
          </p>
        </div>
      )}

      {/* HARDWARE COMPARISON TABLE */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <Shield size={16} color={COLORS.textSecondary} />
          <span style={{ fontSize: 14, fontWeight: 600 }}>HARDWARE COMPARISON ({selectedBoard.name})</span>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${COLORS.borderStrong}`, color: COLORS.textMuted, fontFamily: FONTS.data, fontSize: 11 }}>
              <th style={{ textAlign: 'left', padding: '8px 0' }}>METRIC</th>
              <th style={{ textAlign: 'left', padding: '8px 0' }}>SIMULATED</th>
              <th style={{ textAlign: 'left', padding: '8px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
                HARDWARE
                {validationResult?.hardware_comparison && (
                  <div 
                    title={
                      validationResult.hardware_comparison.measurement_source === 'HARDWARE_MEASURED' ? 'Real-time measurement from connected ESP32' :
                      validationResult.hardware_comparison.measurement_source === 'ESTIMATED_CORRECTION_FACTOR' ? 'Estimated based on ESP32 architecture correction factors' :
                      'Mock data for development'
                    }
                    style={{ 
                      fontSize: 9, 
                      padding: '1px 6px', 
                      borderRadius: 4, 
                      backgroundColor: validationResult.hardware_comparison.measurement_source === 'HARDWARE_MEASURED' ? `${COLORS.accentTeal}20` : 
                                      validationResult.hardware_comparison.measurement_source === 'ESTIMATED_CORRECTION_FACTOR' ? `${COLORS.amber}20` : `${COLORS.textMuted}20`,
                      color: validationResult.hardware_comparison.measurement_source === 'HARDWARE_MEASURED' ? COLORS.accentTeal : 
                             validationResult.hardware_comparison.measurement_source === 'ESTIMATED_CORRECTION_FACTOR' ? COLORS.amber : COLORS.textMuted
                    }}
                  >
                    {validationResult.hardware_comparison.measurement_source === 'HARDWARE_MEASURED' ? '● LIVE' : 
                     validationResult.hardware_comparison.measurement_source === 'ESTIMATED_CORRECTION_FACTOR' ? '⬦ EST.' : 'MOCK'}
                  </div>
                )}
              </th>
              <th style={{ textAlign: 'right', padding: '8px 0' }}>DELTA</th>
            </tr>
          </thead>
          <tbody>
            {(validationResult?.hardware_comparison?.rows || [
              { metric: 'Latency', simulated: '--', hardware: '--', delta: '--', delta_positive: false },
              { metric: 'RAM Peak', simulated: '--', hardware: '--', delta: '--', delta_positive: false },
              { metric: 'Accuracy', simulated: '--', hardware: '--', delta: '--', delta_positive: false }
            ]).map((row, idx) => (
              <tr key={idx} style={{ borderBottom: `1px solid ${COLORS.borderSubtle}` }}>
                <td style={{ padding: '12px 0', color: COLORS.textSecondary }}>{row.metric}</td>
                <td style={{ padding: '12px 0', fontFamily: FONTS.data }}>{row.simulated}</td>
                <td style={{ padding: '12px 0', fontFamily: FONTS.data, color: COLORS.accentTeal }}>{row.hardware}</td>
                <td style={{ padding: '12px 0', textAlign: 'right', fontFamily: FONTS.data, color: row.delta_positive ? COLORS.dangerRed : COLORS.accentTeal }}>
                  {row.delta}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* HARDWARE SWEEP RESULTS TABLE */}
      {hwSweep && (
        <div>
          <div style={{ fontFamily: FONTS.data, fontSize: 9, color: COLORS.textMuted, marginBottom: 12 }}>HARDWARE_SWEEP_RESULTS</div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ color: COLORS.textMuted, fontFamily: FONTS.data, fontSize: 10 }}>
                <th style={{ textAlign: 'left', padding: '4px 8px' }}>ARENA</th>
                <th style={{ textAlign: 'left', padding: '4px 8px' }}>STATUS</th>
                <th style={{ textAlign: 'left', padding: '4px 8px' }}>HW_TIME</th>
                <th style={{ textAlign: 'right', padding: '4px 8px' }}>HW_RAM_USED</th>
              </tr>
            </thead>
            <tbody>
              {hwSweep.map((item, idx) => (
                <tr key={idx} style={{ 
                  backgroundColor: item.status === 'OPTIMAL' ? `${COLORS.accentTeal}08` : 'transparent',
                  borderLeft: `2px solid ${item.status === 'OPTIMAL' ? COLORS.accentTeal : item.status === 'FAIL' ? COLORS.dangerRed : 'transparent'}`,
                  color: item.status === 'FAIL' ? COLORS.textMuted : COLORS.textPrimary
                }}>
                  <td style={{ padding: '8px', fontFamily: FONTS.data }}>{item.arena_kb}KB</td>
                  <td style={{ padding: '8px' }}>
                    <span style={{ 
                      fontSize: 10, 
                      fontWeight: 700, 
                      color: item.status === 'OPTIMAL' ? COLORS.accentTeal : item.status === 'FAIL' ? COLORS.dangerRed : COLORS.blue 
                    }}>
                      {item.status}
                    </span>
                  </td>
                  <td style={{ padding: '8px', fontFamily: FONTS.data }}>{item.time_ms ? `${item.time_ms}ms` : '--'}</td>
                  <td style={{ padding: '8px', textAlign: 'right', fontFamily: FONTS.data }}>{item.arena_used_bytes ? `${(item.arena_used_bytes / 1024).toFixed(1)}KB` : '--'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop: 12, padding: '8px', borderTop: `1px solid ${COLORS.borderStrong}`, display: 'flex', justifyContent: 'space-between', color: COLORS.textMuted, fontSize: 10, fontFamily: FONTS.data }}>
            <span>PORT: {hwPort || 'AUTO'}</span>
            <span>SOURCE: {validationResult?.hardware_comparison?.measurement_source}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default ValidationSection;
