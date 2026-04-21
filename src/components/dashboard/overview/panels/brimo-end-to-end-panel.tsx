import { Typography } from '@mui/material'
import styles from './brimo-end-to-end-panel.module.css'
import HealthinessTreeWrapper from '../wrapper/healthiness-tree-wrapper'
import HealthinessTree from './healthiness-tree'
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { HealthScoreResponse } from '@/modules/models/overviews'
import { formatNumberWithCommas, handleStartEnd } from '@/helper'
import Skeleton from '@/components/system/Skeleton/Skeleton'
import { GetAmountAbuseOverview, GetCountForecastErrorRate, GetHealthScoreOverview } from '@/modules/usecases/overviews'
import { HEALTHINESS_LEGEND, SECTIONS_CONFIG } from './constants/brimo-end-to-end-contstans'
import { timer } from "rxjs";
import { GetForecastErrorRateThreshold } from '@/modules/usecases/forecasting'
import { Tooltip } from 'react-tooltip'

type Node = {
  dataSource: string;
  score: number;
  severity: number;
};

type Section = {
  score: number;
  severity: number;
  nodes: Node[];
};

// Define the type for the entire result
export type MappedHealthinessTree = {
  apps: Section;
  security: Section;
  compute: Section;
  network: Section;
};

// Helper function to get node data
const getNodeData = (data: HealthScoreResponse[], dataSource: string) => {
  return data.find(item => item.data_source === dataSource) || { score: 100, severity: 0 };
};

// Mock function to generate nodes
const generateNodes = (data: HealthScoreResponse[], sectionConfig: { [key: string]: string }) => {
  return Object.entries(sectionConfig).map(([_, value]) => ({
    dataSource: value,
    ...getNodeData(data, value)
  }));
};

// Helper function to calculate the average score of a section's nodes
const calculateAverageScore = (nodes: Node[]): number => {
  if (nodes.length === 0) return 0;
  const totalScore = nodes.reduce((sum, node) => sum + node.score, 0);
  return totalScore / nodes.length;
};

// Helper function to calculate the severity based on nodes' severities
const calculateSeverity = (nodes: Node[]): number => {
  if (nodes.every(node => node.severity === 0)) {
    return 0;
  }
  return Math.min(...nodes.filter(node => node.severity > 0).map(node => node.severity));
};

function playBeep() {
  const audioContext = new (window.AudioContext)();
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  oscillator.type = "square";
  oscillator.frequency.setValueAtTime(300, audioContext.currentTime);

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  gainNode.gain.value = 10

  oscillator.start(audioContext.currentTime);
  gainNode.gain.setValueAtTime(1, audioContext.currentTime); // Start at full volume
  oscillator.stop(audioContext.currentTime + 0.5);
}

function beep(time: number) {
  for (let b = 0; b < time; b++) {
    timer(b * 1000).subscribe(playBeep)
  }
}

interface BRImoEndToEndPanelProps {
  timeRange: string
}

export interface BRImoEndToEndPanelHandle {
  refresh: (timeRange: string) => void
}

const BRImoEndToEndPanel = forwardRef<BRImoEndToEndPanelHandle, BRImoEndToEndPanelProps>(({
  timeRange,
}, ref) => {
  const [isHovered, setIsHovered] = useState(false);
  const [responseData, setResponseData] = useState<HealthScoreResponse[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)
  const [detectAbuseAnomaly, setDetectAbuseAnomaly] = useState<{ is_abuse: boolean, services: string[] }>({ is_abuse: false, services: [] })
  const [errorRateForcast, setErrorRateForcast] = useState({ critical: 0, warning: 0 })
  const [errorRateForcastThreshold, setErrorRateForcastThreshold] = useState({ alert: 0.01, warning: 0.1, percent_warning: 0, percent_alert: 0 })
  const [totalBrimoHealth, setTotalBrimoHealth] = useState(100)
  const audioRef = useRef<HTMLAudioElement>(null)

  // Use useImperativeHandle to expose the custom method
  useImperativeHandle(ref, () => ({
    refresh(timeRange) {
      setIsLoading(true)
      fetchData(timeRange)
    },
  }));

  useEffect(() => {
    setIsLoading(true)
    fetchData()
  }, [timeRange])

  const mappedData: MappedHealthinessTree = useMemo(() => {
    const appsNodes = generateNodes(responseData, SECTIONS_CONFIG.apps);
    const securityNodes = generateNodes(responseData, SECTIONS_CONFIG.security);
    const computeNodes = generateNodes(responseData, SECTIONS_CONFIG.compute);
    const networkNodes = generateNodes(responseData, SECTIONS_CONFIG.network);

    const mapData = {
      apps: {
        nodes: appsNodes,
        score: calculateAverageScore(appsNodes),
        severity: calculateSeverity(appsNodes),
      },
      security: {
        nodes: securityNodes,
        score: calculateAverageScore(securityNodes),
        severity: calculateSeverity(securityNodes),
      },
      compute: {
        nodes: computeNodes,
        score: calculateAverageScore(computeNodes),
        severity: calculateSeverity(computeNodes),
      },
      network: {
        nodes: networkNodes,
        score: calculateAverageScore(networkNodes),
        severity: calculateSeverity(networkNodes),
      },
    }

    let totalScore = responseData.reduce((total, d) => total + d.score, 0)
    setTotalBrimoHealth(totalScore / responseData.length)
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('totalBrimoHealth', String(totalScore / responseData.length))
      } catch {}
    }

    setIsLoading(false)

    return mapData
  }, [responseData]);

  function fetchData(customTimeRange?: string) {
    const { startTime, endTime } = handleStartEnd(customTimeRange ?? timeRange);
    const paramsTime = { start_time: startTime, end_time: endTime };

    GetAmountAbuseOverview(paramsTime)
      .then((res) => {
        if (res.data == null) throw Error("Empty response data")
        setDetectAbuseAnomaly(res.data)
        if (res.data.is_abuse) {
          // audioRef.current?.play()
          beep(3)
        }
        setIsError(false)
      })
      .catch(_ => {
        setIsError(true)
        setIsLoading(false)
      })

    GetHealthScoreOverview(paramsTime)
      .then((res) => {
        if (res.data == null) throw Error("Empty response data")
        setResponseData(res.data)
        setIsError(false)
      })
      .catch(_ => {
        setIsError(true)
        setIsLoading(false)
      })

    GetCountForecastErrorRate(paramsTime.start_time)
      .then((res) => {
        setErrorRateForcast({
          critical: res.data!.critical,
          warning: res.data!.warning
        })
        setIsError(false)
      })
      .catch(_ => {
        setIsError(true)
        setIsLoading(false)
      })

    GetForecastErrorRateThreshold()
      .then((res) => {
        setErrorRateForcastThreshold({
          alert: res.data!.alert,
          warning: res.data!.warning,
          percent_alert: res.data!.percent_alert ?? 0,
          percent_warning: res.data!.percent_warning ?? 0
        })
        setIsError(false)
      })
      .catch(_ => {
        setIsError(true)
        setIsLoading(false)
      })
  }

  const minShowProb = 100
  // const minShowProb = 5
  const minShowTotal = 0

  return (
    <div className="flex flex-col gap-8 card relative">
      <div className='flex items-center justify-between'>
        <div className='flex gap-[15px]'>
          <img
            src={`/assets/dashboard/overview/logo-brimo.svg`}
            width={66}
            height={66}
            alt='logo'
          />
          <div className='flex flex-col gap-[10px]'>
            <Typography
              fontWeight={700}
              fontSize={'20px'}
              lineHeight={'24.38px'}
              color={'white'}
            >
              BRImo End to End
            </Typography>
            <div className='flex gap-[6px]'>
              {isLoading ?
                <Skeleton
                  width={230}
                  height={34}
                /> :
                !isError &&
                <div className='flex items-center gap-2'>
                  {detectAbuseAnomaly.is_abuse &&
                    <>
                      <span id='servicesAbuse'>
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 0C2.7 0 0 2.7 0 6C0 9.3 2.7 12 6 12C9.3 12 12 9.3 12 6C12 2.7 9.3 0 6 0ZM6.6 9H5.4V5.4H6.6V9ZM6.6 4.2H5.4V3H6.6V4.2Z" fill="white" fill-opacity="0.8"></path></svg>
                      </span>
                      <Tooltip
                        key={'#servicesAbuse'}
                        anchorSelect={`#servicesAbuse`}
                        className="py-3 px-4 !bg-[#1A223D] !border-white !rounded-xl !z-20"
                        noArrow
                        opacity={1}
                        style={{
                          boxShadow: "0px 4px 24.5px 0px rgba(0, 0, 0, 0.25)",
                        }}
                      >
                        {detectAbuseAnomaly.services.map((service: string) => (
                          <Typography fontWeight={600} fontSize={10} color={'white'} lineHeight={'12.19px'} align="center">
                            {service}
                          </Typography>
                        )
                        )}
                      </Tooltip>
                    </>
                  }
                  <div className='px-[15px] py-[7px] flex border gap-[10px] rounded-[28px] items-center' style={{ borderColor: detectAbuseAnomaly.is_abuse ? "#D23636" : "#08B96D" }} >
                    <div className={`${detectAbuseAnomaly.is_abuse ? styles.blinking : ''} w-[10px] h-[10px] rounded-full`} style={{ backgroundColor: detectAbuseAnomaly.is_abuse ? "#D23636" : "#08B96D" }} />
                    <Typography
                      fontWeight={700}
                      fontSize={'14px'}
                      lineHeight={'17.07px'}
                      color={detectAbuseAnomaly.is_abuse ? "#D23636" : "#08B96D"}
                    >
                      {detectAbuseAnomaly.is_abuse ? "Abuse Anomaly Detected" : "No Abuse Anomaly"}
                    </Typography>
                  </div>
                </div>

              }
              {/* <audio ref={audioRef} src='/assets/dashboard/overview/abuse-anomaly-alert.mp3' preload='auto' /> */}
              {isLoading ?
                <Skeleton
                  width={230}
                  height={34}
                /> :
                !isError && <div className='px-[15px] py-[7.5px] flex gap-[10px] rounded-[28px] items-center border border-white border-opacity-20' >
                  <Typography
                    fontWeight={700}
                    fontSize={'14px'}
                    lineHeight={'17.07px'}
                    color={'white'}
                  >
                    Total BRImo Health
                  </Typography>
                  <Typography
                    fontWeight={700}
                    fontSize={'14px'}
                    lineHeight={'17.07px'}
                    color={'white'}
                  >
                    {formatNumberWithCommas(totalBrimoHealth)}%
                  </Typography>
                </div>
              }
              <div className="relative">
                {/* Main button */}
                {isLoading ? (
                  <Skeleton width={130} height={34} />
                ) : (
                  !isError && (
                    <div
                      className="px-[15px] py-[7.5px] flex gap-2 rounded-[28px] items-center cursor-pointer"
                      onMouseEnter={() => setIsHovered(true)}
                      onMouseLeave={() => setIsHovered(false)}
                    >
                      <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <g clipPath="url(#clip0_836_1647)">
                          <path
                            d="M22.5764 17.1667H10.5763C9.76463 17.1667 9.07625 17.855 9.07625 18.6667C9.07625 19.4783 9.76463 20.1667 10.5763 20.1667H22.5764C23.388 20.1667 24.0763 19.4783 24.0763 18.6667C24.0763 17.855 23.388 17.1667 22.5764 17.1667ZM22.5764 11.1667H10.5763C9.76463 11.1667 9.07625 11.855 9.07625 12.6667C9.07625 13.4783 9.76463 14.1667 10.5763 14.1667H22.5764C23.388 14.1667 24.0763 13.4783 24.0763 12.6667C24.0763 11.855 23.388 11.1667 22.5764 11.1667ZM10.5763 8.1667H22.5764C23.388 8.1667 24.0763 7.47837 24.0763 6.6667C24.0763 5.85503 23.388 5.1667 22.5764 5.1667H10.5763C9.76463 5.1667 9.07625 5.85503 9.07625 6.6667C9.07625 7.47837 9.76463 8.1667 10.5763 8.1667ZM4.57635 16.4167C3.29955 16.4167 2.19665 17.5196 2.19665 18.7964C2.19665 20.0732 3.29955 21.1762 4.57635 21.1762C5.85315 21.1762 6.95605 20.0732 6.95605 18.7964C6.95605 17.5196 5.85315 16.4167 4.57635 16.4167ZM4.57635 10.4167C3.29955 10.4167 2.19665 11.5196 2.19665 12.7964C2.19665 14.0732 3.29955 15.1762 4.57635 15.1762C5.85315 15.1762 6.95605 14.0732 6.95605 12.7964C6.95605 11.5196 5.85315 10.4167 4.57635 10.4167ZM4.57635 4.4167C3.29955 4.4167 2.19665 5.5196 2.19665 6.7964C2.19665 8.0732 3.29955 9.1762 4.57635 9.1762C5.85315 9.1762 6.95605 8.0732 6.95605 6.7964C6.95605 5.5196 5.85315 4.4167 4.57635 4.4167Z"
                            fill="#3078FF"
                          />
                        </g>
                        <defs>
                          <clipPath id="clip0_836_1647">
                            <rect width="24" height="24" fill="white" />
                          </clipPath>
                        </defs>
                      </svg>
                      <Typography
                        fontWeight={700}
                        fontSize={"14px"}
                        lineHeight={"14.63px"}
                        color={"#3078FF"}
                      >
                        Show Legend
                      </Typography>
                    </div>
                  )
                )}

                {/* Hover Modal */}
                {isHovered && (
                  <div className="absolute left-0 mt-2 w-48 p-4 rounded-lg shadow-lg bg-[#1A223D] text-white z-[9999]">
                    <div className="font-bold text-sm mb-4">SEVERITY</div>
                    <ul className="text-sm space-y-2">
                      <li className="flex items-center font-semibold">
                        <span className="w-2 h-2 rounded-full bg-red-500 mr-2"></span>Very
                        High
                      </li>
                      <li className="flex items-center font-semibold">
                        <span className="w-2 h-2 rounded-full bg-orange-500 mr-2"></span>
                        High
                      </li>
                      <li className="flex items-center font-semibold">
                        <span className="w-2 h-2 rounded-full bg-yellow-500 mr-2"></span>
                        Medium
                      </li>
                      <li className="flex items-center font-semibold">
                        <span className="w-2 h-2 rounded-full bg-green-500 mr-2"></span>
                        Low
                      </li>
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {((errorRateForcastThreshold.percent_warning > minShowProb && errorRateForcast.warning > minShowTotal) ||
          (errorRateForcastThreshold.percent_alert > minShowProb && errorRateForcast.critical > minShowTotal)) &&
          <div className="py-4 px-3 rounded-lg flex flex-col gap-[10px]">
            <div className="flex items-center gap-2 text-[#FFC107] font-bold text-xs justify-end">
              <Typography
                fontWeight={700}
                fontSize={"12px"}
                lineHeight={"13.41px"}
                color={"white"}
              >
                ⚠️ ALERT ERROR RATE PREDICTION
              </Typography>
            </div>


            <div className="flex flex-row gap-2 max-w-lg">
              {(errorRateForcastThreshold.percent_warning > minShowProb && errorRateForcast.warning > minShowTotal) && <div className="flex items-center cursor-pointer bg-[#D3530033] text-white px-2 py-[10px] rounded-md gap-2" onClick={() => {
                window.location.href='/dashboard/forecasting';
                const event = new CustomEvent('updateFilter', { detail: { selectedSource: 'error_rate' } });
                window.dispatchEvent(event);
              }}>
                <svg width="21" height="20" viewBox="0 0 21 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect x="0.901001" width="20" height="20" rx="10" fill="#FF802D" />
                  <path d="M10.9009 12.0272C10.5951 12.0272 10.3387 12.2836 10.3387 12.5894C10.3387 12.8952 10.5951 13.1516 10.9009 13.1516C11.1955 13.1516 11.4631 12.8952 11.4496 12.6029C11.4631 12.2813 11.209 12.0272 10.9009 12.0272Z" fill="white" />
                  <path d="M16.1044 14.0196C16.4574 13.4102 16.4597 12.6838 16.1089 12.0767L12.5874 5.97819C12.2388 5.36429 11.6092 5 10.9031 5C10.197 5 9.56738 5.36654 9.21883 5.97594L5.69286 12.0812C5.34207 12.6951 5.34432 13.4259 5.69961 14.0353C6.05041 14.6379 6.6778 15 7.37939 15H14.4133C15.1172 15 15.7491 14.6334 16.1044 14.0196ZM15.3398 13.5788C15.1442 13.9161 14.7979 14.1162 14.4111 14.1162H7.37714C6.99486 14.1162 6.65081 13.9206 6.45967 13.59C6.26628 13.255 6.26404 12.8547 6.45742 12.5174L9.98339 6.41443C10.1745 6.07938 10.5163 5.88149 10.9031 5.88149C11.2876 5.88149 11.6317 6.08163 11.8228 6.41668L15.3466 12.5197C15.5354 12.848 15.5332 13.2437 15.3398 13.5788Z" fill="white" />
                  <path d="M10.7614 8.08081C10.4938 8.15727 10.3274 8.40013 10.3274 8.69471C10.3409 8.87236 10.3522 9.05225 10.3657 9.2299C10.4039 9.90676 10.4421 10.5701 10.4803 11.247C10.4938 11.4764 10.6715 11.6428 10.9008 11.6428C11.1302 11.6428 11.3101 11.4651 11.3213 11.2335C11.3213 11.0941 11.3213 10.9659 11.3348 10.8242C11.3596 10.3902 11.3866 9.95623 11.4113 9.52223C11.4248 9.24114 11.4495 8.96006 11.463 8.67897C11.463 8.57778 11.4495 8.48783 11.4113 8.39788C11.2966 8.14602 11.029 8.01785 10.7614 8.08081Z" fill="white" />
                </svg>

                <span className="text-xs">
                  <strong>{errorRateForcastThreshold.percent_warning?.toFixed(0)}% probability of {errorRateForcast.warning} errors</strong> exceeding threshold {errorRateForcastThreshold.alert}%
                </span>
              </div>}

              {(errorRateForcastThreshold.percent_alert > minShowProb && errorRateForcast.critical > minShowTotal) && <div className="flex items-center cursor-pointer bg-[#D2363633] text-white px-2 py-[10px] rounded-md gap-2" onClick={() => window.location.href='/dashboard/forecasting'}>
                <svg width="21" height="20" viewBox="0 0 21 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect x="0.901001" width="20" height="20" rx="10" fill="#D23636" />
                  <path d="M10.9009 12.0272C10.5951 12.0272 10.3387 12.2836 10.3387 12.5894C10.3387 12.8952 10.5951 13.1516 10.9009 13.1516C11.1955 13.1516 11.4631 12.8952 11.4496 12.6029C11.4631 12.2813 11.209 12.0272 10.9009 12.0272Z" fill="white" />
                  <path d="M16.1044 14.0196C16.4574 13.4102 16.4597 12.6838 16.1089 12.0767L12.5874 5.97819C12.2388 5.36429 11.6092 5 10.9031 5C10.197 5 9.56737 5.36654 9.21882 5.97594L5.69286 12.0812C5.34206 12.6951 5.34431 13.4259 5.6996 14.0353C6.0504 14.6379 6.67779 15 7.37939 15H14.4133C15.1172 15 15.7491 14.6334 16.1044 14.0196ZM15.3398 13.5788C15.1442 13.9161 14.7979 14.1162 14.4111 14.1162H7.37714C6.99486 14.1162 6.6508 13.9206 6.45967 13.59C6.26628 13.255 6.26403 12.8547 6.45742 12.5174L9.98338 6.41443C10.1745 6.07938 10.5163 5.88149 10.9031 5.88149C11.2876 5.88149 11.6317 6.08163 11.8228 6.41668L15.3465 12.5197C15.5354 12.848 15.5332 13.2437 15.3398 13.5788Z" fill="white" />
                  <path d="M10.7614 8.08081C10.4938 8.15727 10.3274 8.40013 10.3274 8.69471C10.3409 8.87236 10.3521 9.05225 10.3656 9.2299C10.4039 9.90676 10.4421 10.5701 10.4803 11.247C10.4938 11.4764 10.6715 11.6428 10.9008 11.6428C11.1302 11.6428 11.3101 11.4651 11.3213 11.2335C11.3213 11.0941 11.3213 10.9659 11.3348 10.8242C11.3596 10.3902 11.3865 9.95623 11.4113 9.52223C11.4248 9.24114 11.4495 8.96006 11.463 8.67897C11.463 8.57778 11.4495 8.48783 11.4113 8.39788C11.2966 8.14602 11.029 8.01785 10.7614 8.08081Z" fill="white" />
                </svg>
                <span className="text-xs">
                  <strong>{errorRateForcastThreshold.percent_alert?.toFixed(0)}% probability of {errorRateForcast.critical} errors</strong> exceeding threshold {errorRateForcastThreshold.warning}%
                </span>
              </div>}
            </div>
          </div>}


        {/* <div className='px-4 py-[14px] flex gap-6 items-center rounded-[11px] bg-white bg-opacity-5'>
          <Typography
            fontWeight={700}
            fontSize={12}
            lineHeight={'14.63px'}
            color={'white'}
          >
            TOPOLOGY LEGEND
          </Typography>
          <div className='flex gap-4'>
            {HEALTHINESS_LEGEND.map(legend => (
              <div key={legend.label} className='flex gap-2 items-center'>
                <div className={`w-[12px] h-[12px] rounded-[4px]`}
                  style={{
                    backgroundColor: legend.color,
                  }}
                />
                <Typography
                  fontWeight={600}
                  fontSize={14}
                  lineHeight={'17.07px'}
                  color={'white'}
                >
                  {legend.label}
                </Typography>
              </div>
            ))}
          </div>
        </div> */}
      </div>
      <HealthinessTreeWrapper
        isLoading={isLoading}
        isError={isError}
      >
        <HealthinessTree
          data={mappedData}
          timeRange={timeRange}
        />
      </HealthinessTreeWrapper>
    </div>
  )
})

export default BRImoEndToEndPanel
