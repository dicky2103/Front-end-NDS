'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { paths } from '@/paths'
import { handleStartEnd } from '@/helper'

// Map node id to component_name for detail component API
const getComponentNameFromNodeId = (nodeId: string | null): string => {
  if (!nodeId) return 'ocp' // default fallback
  
  // Mapping based on ReactFlowNetworkTopology.tsx lines 815-857
  const componentMap: Record<string, string> = {
    'bricams_domain': 'dns_bricams',
    'cwaf': 'cwaf',
    'internet_module_rgn': 'internet_module',
    'gtm': 'gtm',
    'ltm': 'ltm',
    'dmz_fw': 'dmz_fw',
    'core_switch': 'core_switch',
    'ocp': 'ocp',
    'rabbitmq': 'rabbitmq',
    'nexus': 'nexus',
    'minio': 'minio',
    'redis': 'redis',
    'edb': 'edb',
    'pg_bouncer_edb': 'pg_bouncer',
    'pg_bouncer_pdb': 'pg_bouncer_pdb',
    'pg_pool': 'pg_pool',
    'pdb': 'pdb',
    'logging': 'logging',
    'surrounding': 'surrounding_2',
    'surrounding2': 'surrounding',
    'mongodb': 'mongodb',
    'fw_gajah_mada': 'fw_gajahmada',
    'distribution_switch': 'distribution_switch',
    'dc_ltm': 'dc_ltm',
    'co_fw': 'core_firewall',
    'access_switch': 'access_switch',
    'border_switch': 'border_switch',
    'spine_switch': 'spine_switch',
    'leaf_switch': 'leaf_1',
    'tor_switch': 'tor_switch',
    'border_switch2': 'border_switch',
    'border_switch3': 'border_switch',
    'spine_switch2': 'spine_switch',
    'leaf_switch2': 'leaf_2',
    'spine_switch3': 'spine_switch',
    'leaf_switch3': 'leaf_3',
    'service_switch': 'service_switch',
    'ns_fw': 'fw_non_sslo',
    'svc_minior': 'dns_minior',
    'svc_pyroar': 'dns_pyroar',
    'svc_monferno': 'dns_monferno',
    'svc_qcash_edb': 'dns_qcash_edb',
    'svc_regice': 'dns_regice',
  }
  
  return componentMap[nodeId] || nodeId // fallback to nodeId if not found
}

// Format WIB (UTC+7) to 'YYYY-MM-DD HH:mm:ss'
const formatToWib = (date: Date): string => {
  const utc = date.getTime() + date.getTimezoneOffset() * 60000;
  const wib = new Date(utc + 7 * 60 * 60 * 1000);
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return `${wib.getUTCFullYear()}-${pad(wib.getUTCMonth() + 1)}-${pad(wib.getUTCDate())} ${pad(wib.getUTCHours())}:${pad(wib.getUTCMinutes())}:${pad(wib.getUTCSeconds())}`;
};

// Reusable Other Detail Button Component
function OtherDetailButton({ expandedId }: { expandedId: string | null }) {
  const router = useRouter()
  
  const handleNavigate = () => {
    // Read selected time range string and convert via helper to start/end
    let saved = 'Last 3 minutes'
    if (typeof window !== 'undefined') {
      saved = localStorage.getItem('qcash-flow-selected-range') || 'Last 3 minutes'
    }
    const { startTime, endTime } = handleStartEnd(saved)
    const startStr = String(startTime)
    const endStr = String(endTime)

    // Get component_name from expandedId
    const componentName = getComponentNameFromNodeId(expandedId)
    const url = `${paths.dashboard.detailComponent}?component_name=${encodeURIComponent(componentName)}&start_time=${encodeURIComponent(startStr)}&end_time=${encodeURIComponent(endStr)}`
    router.push(url)
  }

  return (
    <button 
      className="qc-expand__btn" 
      onClick={handleNavigate}
      style={{ padding: '4px 8px', fontSize: '12px', height: '38px' }}
    >
      Other Detail
    </button>
  )
}

// Node Expand Panel Component
interface NodePanelProps {
  expandedId: string | null
  onClose: () => void
  // Loading states
  internetLoading: boolean
  ocpLoading: boolean
  cwafLoading: boolean
  ltmLoading: boolean
  gtmLoading: boolean
  redisLoading: boolean
  mongoLoading: boolean
  minioLoading: boolean
  edbLoading: boolean
  pdbLoading: boolean
  loggingLoading: boolean
  surrounding2Loading: boolean
  surroundingLoading: boolean
  coreLoading: boolean
  dmzLoading: boolean
  cofwLoading: boolean
  distLoading: boolean
  spineLoading: boolean
  borderLoading: boolean
  pgPoolLoading: boolean
  pgBouncerEdbLoading: boolean
  pgBouncerPdbLoading: boolean
  dcLtmLoading: boolean
  leafSwitchLoading: boolean
  leafSwitch2Loading: boolean
  leafSwitch3Loading: boolean
  svcMiniorLoading: boolean
  svcPyroarLoading: boolean
  svcMonfernoLoading: boolean
  svcQcashEdbLoading: boolean
  svcRegiceLoading: boolean
  accessLoading: boolean
  torLoading: boolean
  gajahLoading: boolean
  svcSwitchLoading: boolean
  nsfwLoading: boolean
  rabbitmqLoading: boolean
  nexusLoading: boolean
  // Error states
  internetError: string | null
  ocpError: string | null
  cwafError: string | null
  ltmError: string | null
  gtmError: string | null
  redisError: string | null
  mongoError: string | null
  minioError: string | null
  edbError: string | null
  pdbError: string | null
  loggingError: string | null
  surrounding2Error: string | null
  surroundingError: string | null
  coreError: string | null
  dmzError: string | null
  cofwError: string | null
  distError: string | null
  spineError: string | null
  borderError: string | null
  pgPoolError: string | null
  pgBouncerEdbError: string | null
  pgBouncerPdbError: string | null
  dcLtmError: string | null
  leafSwitchError: string | null
  leafSwitch2Error: string | null
  leafSwitch3Error: string | null
  svcMiniorError: string | null
  svcPyroarError: string | null
  svcMonfernoError: string | null
  svcQcashEdbError: string | null
  svcRegiceError: string | null
  accessError: string | null
  torError: string | null
  gajahError: string | null
  svcSwitchError: string | null
  nsfwError: string | null
  rabbitmqError: string | null
  nexusError: string | null
  // Data states
  internetItems: any[]
  ocpItems: any[]
  cwafItems: any[]
  ltmItems: any[]
  gtmItems: any[]
  redisItems: any[]
  mongoItems: any[]
  minioItems: any[]
  edbItems: any[]
  pdbItems: any[]
  loggingItems: any[]
  surrounding2Items: any[]
  surroundingItems: any[]
  coreItems: any[]
  dmzItems: any[]
  cofwItems: any[]
  distItems: any[]
  spineItems: any[]
  borderItems: any[]
  pgPoolItems: any[]
  pgBouncerEdbItems: any[]
  pgBouncerPdbItems: any[]
  dcLtmItems: any[]
  leafSwitchItems: any[]
  leafSwitch2Items: any[]
  leafSwitch3Items: any[]
  svcMiniorItems: any[]
  svcPyroarItems: any[]
  svcMonfernoItems: any[]
  svcQcashEdbItems: any[]
  svcRegiceItems: any[]
  accessItems: any[]
  torItems: any[]
  gajahItems: any[]
  svcSwitchItems: any[]
  nsfwItems: any[]
  rabbitmqItems: any[]
  nexusItems: any[]
  // Detail enable/disable states
  internetDetail?: string
  ocpDetail?: string
  cwafDetail?: string
  ltmDetail?: string
  gtmDetail?: string
  redisDetail?: string
  mongoDetail?: string
  minioDetail?: string
  edbDetail?: string
  pdbDetail?: string
  loggingDetail?: string
  surrounding2Detail?: string
  surroundingDetail?: string
  coreDetail?: string
  dmzDetail?: string
  cofwDetail?: string
  distDetail?: string
  spineDetail?: string
  borderDetail?: string
  pgPoolDetail?: string
  pgBouncerEdbDetail?: string
  pgBouncerPdbDetail?: string
  dcLtmDetail?: string
  leafSwitchDetail?: string
  leafSwitch2Detail?: string
  leafSwitch3Detail?: string
  svcMiniorDetail?: string
  svcPyroarDetail?: string
  svcMonfernoDetail?: string
  svcQcashEdbDetail?: string
  svcRegiceDetail?: string
  accessDetail?: string
  torDetail?: string
  gajahDetail?: string
  svcSwitchDetail?: string
  nsfwDetail?: string
  rabbitmqDetail?: string
  nexusDetail?: string
}

export default function NodePanel({
  expandedId,
  onClose,
  // Loading states
  internetLoading,
  ocpLoading,
  cwafLoading,
  ltmLoading,
  gtmLoading,
  redisLoading,
  mongoLoading,
  minioLoading,
  edbLoading,
  pdbLoading,
  loggingLoading,
  surrounding2Loading,
  surroundingLoading,
  coreLoading,
  dmzLoading,
  cofwLoading,
  distLoading,
  spineLoading,
  borderLoading,
  pgPoolLoading,
  pgBouncerEdbLoading,
  pgBouncerPdbLoading,
  dcLtmLoading,
  leafSwitchLoading,
  leafSwitch2Loading,
  leafSwitch3Loading,
  svcMiniorLoading,
  svcPyroarLoading,
  svcMonfernoLoading,
  svcQcashEdbLoading,
  svcRegiceLoading,
  accessLoading,
  torLoading,
  gajahLoading,
  svcSwitchLoading,
  nsfwLoading,
  rabbitmqLoading,
  nexusLoading,
  // Error states
  internetError,
  ocpError,
  cwafError,
  ltmError,
  gtmError,
  redisError,
  mongoError,
  minioError,
  edbError,
  pdbError,
  loggingError,
  surrounding2Error,
  surroundingError,
  coreError,
  dmzError,
  cofwError,
  distError,
  spineError,
  borderError,
  pgPoolError,
  pgBouncerEdbError,
  pgBouncerPdbError,
  dcLtmError,
  leafSwitchError,
  leafSwitch2Error,
  leafSwitch3Error,
  svcMiniorError,
  svcPyroarError,
  svcMonfernoError,
  svcQcashEdbError,
  svcRegiceError,
  accessError,
  torError,
  gajahError,
  svcSwitchError,
  nsfwError,
  rabbitmqError,
  nexusError,
  // Data states
  internetItems,
  ocpItems,
  cwafItems,
  ltmItems,
  gtmItems,
  redisItems,
  mongoItems,
  minioItems,
  edbItems,
  pdbItems,
  loggingItems,
  surrounding2Items,
  surroundingItems,
  coreItems,
  dmzItems,
  cofwItems,
  distItems,
  spineItems,
  borderItems,
  pgPoolItems,
  pgBouncerEdbItems,
  pgBouncerPdbItems,
  dcLtmItems,
  leafSwitchItems,
  leafSwitch2Items,
  leafSwitch3Items,
  svcMiniorItems,
  svcPyroarItems,
  svcMonfernoItems,
  svcQcashEdbItems,
  svcRegiceItems,
  accessItems,
  torItems,
  gajahItems,
  svcSwitchItems,
  nsfwItems,
  rabbitmqItems,
  nexusItems,
  // Detail enable/disable states
  internetDetail,
  ocpDetail,
  cwafDetail,
  ltmDetail,
  gtmDetail,
  redisDetail,
  mongoDetail,
  minioDetail,
  edbDetail,
  pdbDetail,
  loggingDetail,
  surrounding2Detail,
  surroundingDetail,
  coreDetail,
  dmzDetail,
  cofwDetail,
  distDetail,
  spineDetail,
  borderDetail,
  pgPoolDetail,
  pgBouncerEdbDetail,
  pgBouncerPdbDetail,
  dcLtmDetail,
  leafSwitchDetail,
  leafSwitch2Detail,
  leafSwitch3Detail,
  svcMiniorDetail,
  svcPyroarDetail,
  svcMonfernoDetail,
  svcQcashEdbDetail,
  svcRegiceDetail,
  accessDetail,
  torDetail,
  gajahDetail,
  svcSwitchDetail,
  nsfwDetail,
  rabbitmqDetail,
  nexusDetail,
}: NodePanelProps) {
  return (
    <>
      {/* Expandable panel for spine_switch */}
      {expandedId === 'spine_switch' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {spineDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {spineLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {spineError && (
              <div className="qc-surround__error">
                {spineError}
              </div>
            )}
            {!spineLoading && !spineError && (
              <SpineSwitchNodes data={spineItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for spine_switch2 */}
      {expandedId === 'spine_switch2' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {svcPyroarDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {spineLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {spineError && (
              <div className="qc-surround__error">
                {spineError}
              </div>
            )}
            {!spineLoading && !spineError && (
              <SpineSwitchNodes data={spineItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for spine_switch3 */}
      {expandedId === 'spine_switch3' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {svcPyroarDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {spineLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {spineError && (
              <div className="qc-surround__error">
                {spineError}
              </div>
            )}
            {!spineLoading && !spineError && (
              <SpineSwitchNodes data={spineItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for border_switch */}
      {expandedId === 'border_switch' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {borderDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {borderLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {borderError && (
              <div className="qc-surround__error">
                {borderError}
              </div>
            )}
            {!borderLoading && !borderError && (
              <BorderSwitchNodes data={borderItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for border_switch2 */}
      {expandedId === 'border_switch2' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {svcPyroarDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {borderLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {borderError && (
              <div className="qc-surround__error">
                {borderError}
              </div>
            )}
            {!borderLoading && !borderError && (
              <BorderSwitchNodes data={borderItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for border_switch3 */}
      {expandedId === 'border_switch3' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {svcPyroarDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {borderLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {borderError && (
              <div className="qc-surround__error">
                {borderError}
              </div>
            )}
            {!borderLoading && !borderError && (
              <BorderSwitchNodes data={borderItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for pg_pool */}
      {expandedId === 'pg_pool' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {pgPoolDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {pgPoolLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {pgPoolError && (
              <div className="qc-surround__error">
                {pgPoolError}
              </div>
            )}
            {!pgPoolLoading && !pgPoolError && (
              <PgPoolNodes data={pgPoolItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for pg_bouncer_edb */}
      {expandedId === 'pg_bouncer_edb' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {pgBouncerEdbDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {pgBouncerEdbLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {pgBouncerEdbError && (
              <div className="qc-surround__error">
                {pgBouncerEdbError}
              </div>
            )}
            {!pgBouncerEdbLoading && !pgBouncerEdbError && (
              <PgBouncerNodes data={pgBouncerEdbItems} label="PG Bouncer (EDB)" />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for pg_bouncer_pdb */}
      {expandedId === 'pg_bouncer_pdb' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {pgBouncerPdbDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {pgBouncerPdbLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {pgBouncerPdbError && (
              <div className="qc-surround__error">
                {pgBouncerPdbError}
              </div>
            )}
            {!pgBouncerPdbLoading && !pgBouncerPdbError && (
              <PgBouncerNodes data={pgBouncerPdbItems} label="PG Bouncer (PDB)" />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for dc_ltm */}
      {expandedId === 'dc_ltm' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {dcLtmDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {dcLtmLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {dcLtmError && (
              <div className="qc-surround__error">
                {dcLtmError}
              </div>
            )}
            {!dcLtmLoading && !dcLtmError && (
              <DcLtmNodes data={dcLtmItems} label="DC LTM" />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for leaf_switch */}
      {expandedId === 'leaf_switch' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {leafSwitchDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {leafSwitchLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {leafSwitchError && (
              <div className="qc-surround__error">
                {leafSwitchError}
              </div>
            )}
            {!leafSwitchLoading && !leafSwitchError && (
              <LeafSwitchNodes data={leafSwitchItems} label="Leaf Switch" />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for leaf_switch2 */}
      {expandedId === 'leaf_switch2' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {leafSwitch2Detail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {leafSwitch2Loading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {leafSwitch2Error && (
              <div className="qc-surround__error">
                {leafSwitch2Error}
              </div>
            )}
            {!leafSwitch2Loading && !leafSwitch2Error && (
              <LeafSwitchNodes data={leafSwitch2Items} label="Leaf Switch2" />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for leaf_switch3 */}
      {expandedId === 'leaf_switch3' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {leafSwitch3Detail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {leafSwitch3Loading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {leafSwitch3Error && (
              <div className="qc-surround__error">
                {leafSwitch3Error}
              </div>
            )}
            {!leafSwitch3Loading && !leafSwitch3Error && (
              <LeafSwitchNodes data={leafSwitch3Items} label="Leaf Switch3" />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for svc_minior */}
      {expandedId === 'svc_minior' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {svcMiniorDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {svcMiniorLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {svcMiniorError && (
              <div className="qc-surround__error">
                {svcMiniorError}
              </div>
            )}
            {!svcMiniorLoading && !svcMiniorError && (
              <SvcMiniorNodes data={svcMiniorItems} label="SVC Minior" />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for svc_pyroar */}
      {expandedId === 'svc_pyroar' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {svcPyroarDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {svcPyroarLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {svcPyroarError && (
              <div className="qc-surround__error">
                {svcPyroarError}
              </div>
            )}
            {!svcPyroarLoading && !svcPyroarError && (
              <SvcPyroarNodes data={svcPyroarItems} label="SVC Pyroar" />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for svc_monferno */}
      {expandedId === 'svc_monferno' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {svcMonfernoDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {svcMonfernoLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {svcMonfernoError && (
              <div className="qc-surround__error">
                {svcMonfernoError}
              </div>
            )}
            {!svcMonfernoLoading && !svcMonfernoError && (
              <SvcMonfernoNodes data={svcMonfernoItems} label="SVC Monferno" />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for svc_qcash_edb */}
      {expandedId === 'svc_qcash_edb' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {svcQcashEdbDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {svcQcashEdbLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {svcQcashEdbError && (
              <div className="qc-surround__error">
                {svcQcashEdbError}
              </div>
            )}
            {!svcQcashEdbLoading && !svcQcashEdbError && (
              <SvcQcashEdbNodes data={svcQcashEdbItems} label="SVC QCash EDB" />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for svc_regice */}
      {expandedId === 'svc_regice' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {svcRegiceDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {svcRegiceLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {svcRegiceError && (
              <div className="qc-surround__error">
                {svcRegiceError}
              </div>
            )}
            {!svcRegiceLoading && !svcRegiceError && (
              <SvcRegiceNodes data={svcRegiceItems} label="SVC Regice" />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for access_switch */}
      {expandedId === 'access_switch' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {accessDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {accessLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {accessError && (
              <div className="qc-surround__error">
                {accessError}
              </div>
            )}
            {!accessLoading && !accessError && (
              <AccessSwitchNodes data={accessItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for tor_switch */}
      {expandedId === 'tor_switch' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {torDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {torLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {torError && (
              <div className="qc-surround__error">
                {torError}
              </div>
            )}
            {!torLoading && !torError && (
              <ToRNodes data={torItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for fw_gajah_mada */}
      {expandedId === 'fw_gajah_mada' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {gajahDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {gajahLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {gajahError && (
              <div className="qc-surround__error">
                {gajahError}
              </div>
            )}
            {!gajahLoading && !gajahError && (
              <GajahMadaNodes data={gajahItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for service_switch */}
      {expandedId === 'service_switch' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {svcSwitchDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {svcSwitchLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {svcSwitchError && (
              <div className="qc-surround__error">
                {svcSwitchError}
              </div>
            )}
            {!svcSwitchLoading && !svcSwitchError && (
              <ServiceSwitchNodes data={svcSwitchItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for ns_fw */}
      {expandedId === 'ns_fw' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {nsfwDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {nsfwLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {nsfwError && (
              <div className="qc-surround__error">
                {nsfwError}
              </div>
            )}
            {!nsfwLoading && !nsfwError && (
              <NSFWNodes data={nsfwItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for internet_module_rgn */}
      {expandedId === 'internet_module_rgn' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {internetDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {internetLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {internetError && (
              <div className="qc-surround__error">
                {internetError}
              </div>
            )}
            {!internetLoading && !internetError && (
              <ISPProviders data={internetItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for ocp */}
      {expandedId === 'ocp' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {ocpDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {ocpLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {ocpError && (
              <div className="qc-surround__error">
                {ocpError}
              </div>
            )}
            {!ocpLoading && !ocpError && (!Array.isArray(ocpItems) || ocpItems.length === 0) && (
              <div className="qc-surround__empty text-red-400">Data Not Available</div>
            )}
            {!ocpLoading && !ocpError && Array.isArray(ocpItems) && ocpItems.length > 0 && (
              <OCPServices data={ocpItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for cwaf */}
      {expandedId === 'cwaf' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {cwafDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {cwafLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {cwafError && (
              <div className="qc-surround__error">
                {cwafError}
              </div>
            )}
            {!cwafLoading && !cwafError && (
              <CWAFNodes data={cwafItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for ltm */}
      {expandedId === 'ltm' && (
        <LTMExpandPanel 
          onClose={onClose}
          ltmLoading={ltmLoading}
          ltmError={ltmError}
          ltmItems={ltmItems}
          ltmDetail={ltmDetail}
          expandedId={expandedId}
        />
      )}

      {/* Expandable panel for gtm */}
      {expandedId === 'gtm' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {gtmDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {gtmLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {gtmError && (
              <div className="qc-surround__error">
                {gtmError}
              </div>
            )}
            {!gtmLoading && !gtmError && (
              <GTMServices data={gtmItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for redis */}
      {expandedId === 'redis' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {redisDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {redisLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {redisError && (
              <div className="qc-surround__error">
                {redisError}
              </div>
            )}
            {!redisLoading && !redisError && (
              <RedisNodes data={redisItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for mongodb */}
      {expandedId === 'mongodb' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {mongoDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {mongoLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {mongoError && (
              <div className="qc-surround__error">
                {mongoError}
              </div>
            )}
            {!mongoLoading && !mongoError && (
              <MongoNodes data={mongoItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for minio */}
      {expandedId === 'minio' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {minioDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {minioLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {minioError && (
              <div className="qc-surround__error">
                {minioError}
              </div>
            )}
            {!minioLoading && !minioError && (
              <MinioNodes data={minioItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for edb */}
      {expandedId === 'edb' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {edbDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {edbLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {edbError && (
              <div className="qc-surround__error">
                {edbError}
              </div>
            )}
            {!edbLoading && !edbError && (
              <EdbNodes data={edbItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for pdb */}
      {expandedId === 'pdb' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {pdbDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {pdbLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {pdbError && (
              <div className="qc-surround__error">
                {pdbError}
              </div>
            )}
            {!pdbLoading && !pdbError && (
              <PdbNodes data={pdbItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for logging */}
      {expandedId === 'logging' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {loggingDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {loggingLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {loggingError && (
              <div className="qc-surround__error">
                {loggingError}
              </div>
            )}
            {!loggingLoading && !loggingError && (
              <LoggingNodes data={loggingItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for rabbitmq */}
      {expandedId === 'rabbitmq' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {rabbitmqDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {rabbitmqLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {rabbitmqError && (
              <div className="qc-surround__error">
                {rabbitmqError}
              </div>
            )}
            {!rabbitmqLoading && !rabbitmqError && (
              <RabbitMQNodes data={rabbitmqItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for nexus */}
      {expandedId === 'nexus' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {nexusDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {nexusLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {nexusError && (
              <div className="qc-surround__error">
                {nexusError}
              </div>
            )}
            {!nexusLoading && !nexusError && (
              <NexusNodes data={nexusItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for surrounding2 */}
      {expandedId === 'surrounding2' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {surrounding2Detail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {surrounding2Loading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {surrounding2Error && (
              <div className="qc-surround__error">
                {surrounding2Error}
              </div>
            )}
            {!surrounding2Loading && !surrounding2Error && (
              <SurroundingNodes data={surrounding2Items} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for surrounding */}
      {expandedId === 'surrounding' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {surroundingDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {surroundingLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {surroundingError && (
              <div className="qc-surround__error">
                {surroundingError}
              </div>
            )}
            {!surroundingLoading && !surroundingError && (
              <SurroundingNodes data={surroundingItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for core_switch */}
      {expandedId === 'core_switch' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {coreDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {coreLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {coreError && (
              <div className="qc-surround__error">
                {coreError}
              </div>
            )}
            {!coreLoading && !coreError && (
              <CoreNodes data={coreItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for dmz_fw */}
      {expandedId === 'dmz_fw' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {dmzDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {dmzLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {dmzError && (
              <div className="qc-surround__error">
                {dmzError}
              </div>
            )}
            {!dmzLoading && !dmzError && (
              <DMZNodes data={dmzItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for co_fw */}
      {expandedId === 'co_fw' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {cofwDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {cofwLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {cofwError && (
              <div className="qc-surround__error">
                {cofwError}
              </div>
            )}
            {!cofwLoading && !cofwError && (
              <COFWNodes data={cofwItems} />
            )}
          </div>
        </div>
      )}

      {/* Expandable panel for distribution_switch */}
      {expandedId === 'distribution_switch' && (
        <div 
          className="qc-expand qc-expand--inside" 
          style={{ 
            top: '50%', 
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="qc-expand__header">
            <button 
              className="qc-expand__btn" 
              onClick={onClose}
            >
              Collapse
            </button>
            {distDetail === 'enable' && (
              <OtherDetailButton expandedId={expandedId} />
            )}
          </div>
          <div className="qc-surround">
            {distLoading && (
              <div className="qc-surround__loading">
                Loading...
              </div>
            )}
            {distError && (
              <div className="qc-surround__error">
                {distError}
              </div>
            )}
            {!distLoading && !distError && (
              <DistributionNodes data={distItems} />
            )}
          </div>
        </div>
      )}
    </>
  )
}

// LTM Expand Panel Component
function LTMExpandPanel({ 
  onClose, 
  ltmLoading, 
  ltmError, 
  ltmItems,
  ltmDetail,
  expandedId
}: { 
  onClose: () => void; 
  ltmLoading: boolean; 
  ltmError: string | null; 
  ltmItems: any[];
  ltmDetail?: string;
  expandedId: string | null;
}) {
  const [highestSeverity, setHighestSeverity] = React.useState(0);

  const getPanelBorderClass = (severity: number) => {
    return severity === 0 ? 'border-green-500' :
           severity === 1 ? 'border-green-500' :
           severity === 2 ? 'border-yellow-500' :
           'border-red-500';
  };

  const handleSeverityChange = (severity: number) => {
    console.log('LTM Panel - Severity changed to:', severity);
    setHighestSeverity(severity);
  };

  return (
    <div 
      className={`qc-expand qc-expand--inside`}
      style={{ 
        top: '50%', 
        left: '50%',
        transform: 'translate(-50%, -50%)',
        border: `2px solid ${
          highestSeverity === 0 || highestSeverity === 1 ? '#10b981' : // green-500
          highestSeverity === 2 ? '#eab308' : // yellow-500
          '#ef4444' // red-500
        }`
      }}
    >
      <div className="qc-expand__header">
        <button 
          className="qc-expand__btn" 
          onClick={onClose}
        >
          Collapse
        </button>
        {ltmDetail === 'enable' && (
          <OtherDetailButton expandedId={expandedId} />
        )}
      </div>
      <div className="qc-surround">
        {ltmLoading && (
          <div className="qc-surround__loading">
            Loading...
          </div>
        )}
        {ltmError && (
          <div className="qc-surround__error">
            {ltmError}
          </div>
        )}
        {!ltmLoading && !ltmError && (
          <LTMServices data={ltmItems} onSeverityChange={handleSeverityChange} />
        )}
      </div>
    </div>
  );
}

// Node Components (moved from ReactFlowNetworkTopology.tsx)
function CoreNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };

  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">Core Switch — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">C</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function DMZNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">DMZ FW — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon"><img src="/assets/dashboard/overview-qcash/firewall.png" alt="DMZ FW" /></div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function CWAFNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">CWAF — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon"><img src="/assets/dashboard/overview-qcash/cwaf.png" alt="CWAF" /></div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function BorderSwitchNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">Border Switch — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">B</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function COFWNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">CO FW — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">F</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function DistributionNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">Distribution Switch — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">D</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function PgPoolNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">PG Pool — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">P</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
                {item.identifier_name && (
                  <div className="qc-isp-subtitle">{item.identifier_name}</div>
                )}
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function PgBouncerNodes({ data = [], label = 'PG Bouncer' }: { data: any[]; label?: string }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">{label} — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">B</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
                {item.identifier_name && (
                  <div className="qc-isp-subtitle">{item.identifier_name}</div>
                )}
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function DcLtmNodes({ data = [], label = 'DC LTM' }: { data: any[]; label?: string }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">{label} — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">D</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function LeafSwitchNodes({ data = [], label = 'Leaf Switch' }: { data: any[]; label?: string }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">{label} — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">L</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function SvcMiniorNodes({ data = [], label = 'SVC Minior' }: { data: any[]; label?: string }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">{label} — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">S</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function SvcPyroarNodes({ data = [], label = 'SVC Pyroar' }: { data: any[]; label?: string }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">{label} — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">P</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function SvcMonfernoNodes({ data = [], label = 'SVC Monferno' }: { data: any[]; label?: string }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">{label} — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">M</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function SvcQcashEdbNodes({ data = [], label = 'SVC QCash EDB' }: { data: any[]; label?: string }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">{label} — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">Q</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function SvcRegiceNodes({ data = [], label = 'SVC Regice' }: { data: any[]; label?: string }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">{label} — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">R</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function SpineSwitchNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">Spine Switch — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">S</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function AccessSwitchNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">Access Switch — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">A</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
                {item.interface_name ? (
                  <div className="text-xs text-slate-300">{String(item.interface_name)}</div>
                ) : null}
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function ToRNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">ToR Switch — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">T</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function GajahMadaNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">FW Gajah Mada — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">F</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function ServiceSwitchNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">Service Switch — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">S</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function NSFWNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };
  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">NS FW (Non SSLO) — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const title = item.node_name || item.identifier || 'Unknown';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">N</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{title}</div>
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function ISPProviders({ data = [] }: { data: any[] }) {
  const getHealthiness = (sev?: number) => {
    if (sev === 0 || sev === 1) return 100;
    if (sev === 2) return 99;
    if (sev === 3) return 97;
    return 100;
  };

  const getSeverityClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };

  // Resolve provider logo path by identifier (extend as needed)
  const getProviderLogo = (identifier: string): string | null => {
    const name = String(identifier || '').toUpperCase();
    // Known mappings (update paths once provider logos are added to public assets)
    const PROVIDER_LOGOS: Record<string, string> = {
      'TELKOMSEL': '/assets/dashboard/overview-qcash/telkomsel.svg',
      'TELKOM': '/assets/dashboard/overview-qcash/telkom.png',
      'INDOSAT': '/assets/dashboard/overview-qcash/indosat.png',
      'XL': '/assets/dashboard/overview-qcash/XL.png',
      'LINKNET': '/assets/dashboard/overview-qcash/LinkNet.png',
    };

    for (const key of Object.keys(PROVIDER_LOGOS)) {
      if (name.includes(key)) return PROVIDER_LOGOS[key];
    }
    // Generic ISP icon as fallback if no specific logo is available
    return '/assets/dashboard/overview/node-icon-isp.svg';
  };

  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">Internet Module RGN</h2>
      {data.map((item, idx) => {
        const node_name = item.node_name || 'Unknown';
        const interface_name = item.interface_name || '';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        const logo = getProviderLogo(node_name);
        return (
          <article key={idx} className={`qc-isp-card ${getSeverityClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">{logo ? <img src={logo} alt={node_name} /> : String(node_name).charAt(0)}</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{node_name}</div>
                {interface_name && <div className="qc-isp-subtitle">{interface_name}</div>}
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function OCPServices({ data = [] }: { data: any[] }) {
  return (
    <div className="p-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">OCP - Services</h2>
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-3">
        {data.map((item, idx) => {
          const sev = Number(item?.severity ?? 0);
          const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
          const pillClass = sev === 3
            ? 'bg-red-500/20 text-red-300'
            : sev === 2
              ? 'bg-yellow-500/20 text-yellow-300'
              : 'bg-green-500/20 text-green-300';

          const appName = String(item?.identifier_name ?? 'Unknown');
          const serviceName = String(item?.identifier ?? 'Unknown');

          const getMetric = (metricName: string): number | null => {
            const metrics: string[] | undefined = item?.list_metric;
            const values: number[] | undefined = item?.list_value;
            if (!Array.isArray(metrics) || !Array.isArray(values)) return null;
            const i = metrics.findIndex(m => String(m).toLowerCase() === metricName.toLowerCase());
            if (i < 0 || i >= values.length) return null;
            const val = Number(values[i]);
            return Number.isFinite(val) ? val : null;
          };

          const responseTime = getMetric('ResponseTime');
          const failureRate = getMetric('FailureRate');

          return (
            <article
              key={idx}
              className="rounded-lg border border-slate-700 p-4 bg-gradient-to-br from-slate-900/40 to-slate-900/20 hover:from-slate-800/40 hover:to-slate-800/20 transition-all duration-200"
            >
              <div className="flex items-start justify-between">
                <div className="grid grid-cols-[64px_8px_auto] gap-y-1 text-xs text-slate-300">
                  <div className="text-slate-400">Apps</div>
                  <div className="text-slate-500">:</div>
                  <div className="text-white font-semibold">{appName}</div>

                  <div className="text-slate-400">Service</div>
                  <div className="text-slate-500">:</div>
                  <div className="text-white font-semibold">{serviceName}</div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${pillClass}`}>{sevText}</span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="text-xs">
                  <div className="text-slate-400">Response Time</div>
                  <div className="text-slate-200 font-semibold mt-1">{responseTime !== null ? `${responseTime} ms` : '-'}</div>
                </div>
                <div className="text-xs">
                  <div className="text-slate-400">Error Rate</div>
                  <div className="text-slate-200 font-semibold mt-1">{failureRate !== null ? `${failureRate} %` : '-'}</div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function LTMServices({ data = [], onSeverityChange }: { data: any[]; onSeverityChange?: (severity: number) => void }) {
  // Separate RGN-DZ-LT items from vs/pool items
  const rgnItems = data.filter(item => 
    item.identifier && item.identifier.includes('RGN-DZ-LT')
  );
  const vsPoolItems = data.filter(item => 
    item.identifier && (item.identifier.includes('/Common/vs_') || item.identifier.includes('/Common/pool_'))
  );

  // Get the highest severity level from all items
  const getHighestSeverity = () => {
    const allItems = [...rgnItems, ...vsPoolItems];
    if (allItems.length === 0) return 0;
    
    const maxSeverity = Math.max(...allItems.map(item => item.severity || 0));
    return maxSeverity;
  };

  const highestSeverity = getHighestSeverity();

  // Notify parent component about severity change
  React.useEffect(() => {
    console.log('LTMServices - Highest severity:', highestSeverity);
    if (onSeverityChange) {
      onSeverityChange(highestSeverity);
    }
  }, [highestSeverity, onSeverityChange]);

  const getStatusText = (severity: number) => {
    return severity === 0 ? 'Normal' : 
           severity === 1 ? 'Info' : 
           severity === 2 ? 'Warning' : 'Critical';
  };

  const getStatusClass = (severity: number) => {
    return severity === 0 ? 'bg-green-500/20 text-green-300' :
           severity === 1 ? 'bg-green-500/20 text-green-300' :
           severity === 2 ? 'bg-yellow-500/20 text-yellow-300' :
           'bg-red-500/20 text-red-300';
  };

  const getStatusDot = (severity: number) => {
    return severity === 0 ? 'bg-green-500' :
           severity === 1 ? 'bg-green-500' :
           severity === 2 ? 'bg-yellow-500' :
           'bg-red-500';
  };

  const getBorderClass = (severity: number) => {
    return severity === 0 ? 'border-green-500' :
           severity === 1 ? 'border-green-500' :
           severity === 2 ? 'border-yellow-500' :
           'border-red-500';
  };

  return (
    <div className="p-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">LTM</h2>
        </div>
      </div>

      {/* RGN-DZ-LT Section */}
      {rgnItems.length > 0 && (
        <div className="mt-3">
          <h3 className="text-md font-bold text-green-400 mb-3">RGN-DZ-LT</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {rgnItems.map((item, idx) => (
              <article
                key={idx}
                className={`rounded-lg border ${getBorderClass(item.severity || 0)} p-3 bg-gradient-to-br from-slate-900/40 to-slate-900/20 hover:from-slate-800/40 hover:to-slate-800/20 transition-all duration-200`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${getStatusDot(item.severity || 0)}`}></div>
                    <div>
                      <h3 className="font-semibold text-white text-xs">{item.identifier}</h3>
                    </div>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusClass(item.severity || 0)}`}>
                    {getStatusText(item.severity || 0)}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* VS and Pool Section */}
      {vsPoolItems.length > 0 && (
        <div className="mt-6">
          <h3 className="text-md font-bold text-green-400 mb-3">Virtual Servers & Pools</h3>
          <div className="grid grid-cols-2 gap-3">
            {vsPoolItems.map((item, idx) => (
              <article
                key={idx}
                className={`rounded-lg border ${getBorderClass(item.severity || 0)} p-3 bg-gradient-to-br from-slate-900/40 to-slate-900/20 hover:from-slate-800/40 hover:to-slate-800/20 transition-all duration-200`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${getStatusDot(item.severity || 0)}`}></div>
                    <div>
                      <h3 className="font-semibold text-white text-xs">{item.identifier}</h3>
                    </div>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusClass(item.severity || 0)}`}>
                    {getStatusText(item.severity || 0)}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function GTMServices({ data = [] }: { data: any[] }) {
  return (
    <div className="p-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">GTM</h2>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {data.map((item, idx) => {
          return (
            <article
              key={idx}
              className="rounded-lg border border-slate-700 p-3 bg-gradient-to-br from-slate-900/40 to-slate-900/20 hover:from-slate-800/40 hover:to-slate-800/20 transition-all duration-200"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${
                    (item.severity || 0) === 0 ? 'bg-green-500' :
                    (item.severity || 0) === 1 ? 'bg-green-500' :
                    (item.severity || 0) === 2 ? 'bg-yellow-500' :
                    'bg-red-500'
                  }`}></div>
                  <div>
                    <h3 className="font-semibold text-white text-xs">{item.node_name || item.interface_name || 'Unknown GTM Virtual Server'}</h3>
                  </div>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className={`px-1 py-0.5 rounded-full text-xs font-medium ${
                  (item.severity || 0) === 0 ? 'bg-green-500/20 text-green-300' :
                  (item.severity || 0) === 1 ? 'bg-green-500/20 text-green-300' :
                  (item.severity || 0) === 2 ? 'bg-yellow-500/20 text-yellow-300' :
                  'bg-red-500/20 text-red-300'
                }`}>
                  {(item.severity || 0) === 0 ? 'Normal' :
                   (item.severity || 0) === 1 ? 'Info' :
                   (item.severity || 0) === 2 ? 'Warning' : 'Critical'}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function RedisNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };

  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">Redis — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const identifier = item.identifier || 'Unknown';
        const identifierName = item.identifier_name || '';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">R</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{identifier}</div>
                {identifierName && <div className="qc-isp-subtitle">{identifierName}</div>}
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function MongoNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };

  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">MongoDB — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const identifier = item.identifier || 'Unknown';
        const identifierName = item.identifier_name || '';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">M</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{identifier}</div>
                {identifierName && <div className="qc-isp-subtitle">{identifierName}</div>}
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function MinioNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };

  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">Minio — Buckets/Services</h2>
      {data.map((item: any, idx: number) => {
        const identifier = item.identifier || 'Unknown';
        const identifierName = item.identifier_name || '';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">S</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{identifier}</div>
                {identifierName && <div className="qc-isp-subtitle">{identifierName}</div>}
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function EdbNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };

  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">EDB — Databases</h2>
      {data.map((item: any, idx: number) => {
        const identifier = item.identifier || 'Unknown';
        const identifierName = item.identifier_name || '';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">E</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{identifier}</div>
                {identifierName && <div className="qc-isp-subtitle">{identifierName}</div>}
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function PdbNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };

  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">PDB — Databases</h2>
      {data.map((item: any, idx: number) => {
        const identifier = item.identifier || 'Unknown';
        const identifierName = item.identifier_name || '';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">P</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{identifier}</div>
                {identifierName && <div className="qc-isp-subtitle">{identifierName}</div>}
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function LoggingNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };

  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">Logging — Services</h2>
      {data.map((item: any, idx: number) => {
        const identifier = item.identifier || 'Unknown';
        const identifierName = item.identifier_name || '';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">L</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{identifier}</div>
                {identifierName && <div className="qc-isp-subtitle">{identifierName}</div>}
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function SurroundingNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };

  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">Surrounding — Services</h2>
      {data.map((item: any, idx: number) => {
        const identifier = item.identifier || 'Unknown';
        const identifierName = item.identifier_name || '';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">S</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{identifier}</div>
                {identifierName && <div className="qc-isp-subtitle">{identifierName}</div>}
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function RabbitMQNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };

  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">RabbitMQ — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const identifier = item.identifier || 'Unknown';
        const identifierName = item.identifier_name || '';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">R</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{identifier}</div>
                {identifierName && <div className="qc-isp-subtitle">{identifierName}</div>}
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function NexusNodes({ data = [] }: { data: any[] }) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok';
    if (sev === 2) return 'qc-isp-card--warn';
    return 'qc-isp-card--crit';
  };

  return (
    <div className="qc-isp-list">
      <h2 className="text-lg font-bold text-white">Nexus — Nodes</h2>
      {data.map((item: any, idx: number) => {
        const identifier = item.identifier || 'Unknown';
        const identifierName = item.identifier_name || '';
        const sev = typeof item.severity === 'number' ? item.severity : 0;
        const sevText = sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal';
        return (
          <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
            <div className="qc-isp-head">
              <div className="qc-isp-icon">N</div>
              <div className="qc-isp-title-wrap">
                <div className="qc-isp-title">{identifier}</div>
                {identifierName && <div className="qc-isp-subtitle">{identifierName}</div>}
              </div>
            </div>
            <div className="qc-isp-meta">
              <span className="qc-isp-label"></span>
              <span className="qc-isp-value">{sevText}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}
