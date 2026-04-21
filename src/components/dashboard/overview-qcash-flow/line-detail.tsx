'use client'

import React from 'react'

type LineItem = { identifier?: string; identifier_name?: string; node_name?: string; interface_name?: string; severity?: number; title?: string; metric_name?: string }

type LinePanelProps = {
  items: Array<LineItem>
  loading: boolean
  error: string | null
  onClose: () => void
  primaryField?: keyof LineItem
  secondaryField?: keyof LineItem
  tertiaryField?: keyof LineItem
  icon?: string | React.ReactNode
  title?: string
}

export default function LinePanel({ items = [], loading, error, onClose, primaryField, secondaryField, tertiaryField, icon, title = "Line Connection Details" }: LinePanelProps) {
  const getClass = (sev?: number) => {
    if (sev === 0 || sev === 1) return 'qc-isp-card--ok'
    if (sev === 2) return 'qc-isp-card--warn'
    return 'qc-isp-card--crit'
  }

  const sevText = (sev?: number) => (sev === 3 ? 'Critical' : sev === 2 ? 'Warning' : 'Normal')

  // Resolve provider logo path by identifier (same as ISPProviders)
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
    <div 
      className="qc-expand qc-expand--inside" 
      style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}
    >
      <div className="qc-expand__header">
        <button className="qc-expand__btn" onClick={onClose}>Collapse</button>
      </div>
      <div className="qc-expand__title">{title}</div>
      <div className="qc-surround">
        {loading && (
          <div className="qc-surround__loading">Loading...</div>
        )}
        {error && (
          <div className="qc-surround__error">{error}</div>
        )}
        {!loading && !error && (!Array.isArray(items) || items.length === 0) && (
          <div className="qc-surround__empty text-red-400">Data Not Available</div>
        )}
        {!loading && !error && Array.isArray(items) && items.length > 0 && (
          <div className="qc-isp-list">
            {items.map((item, idx) => {
              const primary = primaryField ? (item[primaryField] as string | undefined) : (item.identifier_name || item.identifier || item.node_name)
              const fallbackTitle = primary || 'Unknown'
              const secondary = secondaryField ? (item[secondaryField] as string | undefined) : undefined
              const tertiary = tertiaryField ? (item[tertiaryField] as string | undefined) : undefined
              const sev = typeof item.severity === 'number' ? item.severity : 0
              
              // Determine icon to use: custom icon, provider logo based on title, or default
              let displayIcon;
              if (icon) {
                displayIcon = typeof icon === 'string' ? icon : icon;
              } else if (item.title) {
                const providerLogo = getProviderLogo(item.title);
                displayIcon = providerLogo ? <img src={providerLogo} alt={item.title} /> : '↔';
              } else {
                displayIcon = '↔';
              }
              
              return (
                <article key={idx} className={`qc-isp-card ${getClass(item.severity)}`}>
                  <div className="qc-isp-head">
                    <div className="qc-isp-icon">{displayIcon}</div>
                    <div className="qc-isp-title-wrap">
                      <div className="qc-isp-title">{fallbackTitle}</div>
                      {secondary && (
                        <div className="text-slate-300 text-xs font-normal">{secondary}</div>
                      )}
                      {tertiary && (
                        <div className="text-slate-400 text-xs font-normal">{tertiary}</div>
                      )}
                    </div>
                  </div>
                  <div className="qc-isp-meta">
                    <span className="qc-isp-label"></span>
                    <span className="qc-isp-value">{sevText(sev)}</span>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}


