'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation'; // Import usePathname/useRouter from Next.js
import { Button, Typography } from '@mui/material';
import { GetNotificationList } from '@/modules/usecases/notification';
import { authClient } from '@/lib/auth/client';
import { useUser } from '@/hooks/use-user';
import { logger } from '@/lib/default-logger';
import { useEffect, useState } from 'react';
import { MobileNav } from './mobile-nav';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Link from 'next/link'; // Import Link from Next.js
import useInterval from '@/hooks/use-interval';
import { useMaintenance } from '@/contexts/maintenance-context';


interface Notification {
  source_identifier: string;
  source: string;
  fungsi: string;
  anomaly_identifier: string;
  anomaly_description: string;
  identifier: string;
  identifier_alias: string;
  timestamp_identifier: string;
  timestamp: string;
  site: string;
  site_identifier: string;
}

interface MainNavProps {
  toggleSideNav: () => void;
}

interface UserInfo {
  name: string;
  avatar: string;
  country: string;
  city: string;
  timezone: string;
}

export function MainNav({ toggleSideNav }: MainNavProps): React.JSX.Element {
  const [openNav, setOpenNav] = React.useState<boolean>(false);
  const { isMaintenance } = useMaintenance();
  // const [isSidebarOpen, setIsSidebarOpen] = React.useState<boolean>(false);
  const [isNotifDetailsOpen, setIsNotifDetailsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isUserDetailsOpen, setIsUserDetailsOpen] = React.useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isError, setIsError] = useState<boolean>(false);
  const [userInfo, setUserInfo] = React.useState<UserInfo>({
    name: '',
    avatar: '/assets/avatar.png', // Default avatar
    country: 'Indonesia',
    city: 'Jakarta',
    timezone: 'GTM-7',
  });

  const notifRef = React.useRef<HTMLDivElement | null>(null);
  const userRef = React.useRef<HTMLDivElement | null>(null);
  const { checkSession } = useUser();
  const pathname = usePathname(); // Grabbing current path
  const nextRouter = useRouter();

  const getCurrentDateFormatted = (): string => {
    const now = new Date();
    const options: Intl.DateTimeFormatOptions = {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    };
    return now.toLocaleDateString('en-US', options);
  };

  const formattedDate = getCurrentDateFormatted();

  const renderOverviewStack = (): React.ReactElement => {
    let title = 'Hardening Server';
    const titleFontSize = pathname === '/dashboard/overview-qcash-flow' ? 22 : undefined;

    switch (pathname) {
      case '/dashboard':
        title = 'Overview';
        break;
      case '/dashboard/anomaly-detection':
        title = 'Anomaly Detection';
        break;
      case '/dashboard/forecasting':
        title = 'Forecasting';
        break;
      case '/dashboard/root-cause-analysis':
        title = 'Root Cause Analysis';
        break;
      case '/dashboard/anomaly-notification':
        title = 'Anomaly Notification';
        break;
      case '/dashboard/users-management':
        title = 'Users Management';
        break;
      case '/dashboard/overview-all-aplication':
        title = 'Overview All Application';
        break;
      case '/dashboard/overview-qcash-flow':
        title = 'Overview QCash Flow';
        break;
      case '/dashboard/detail-ocp-qcash':
        title = 'Detail OCP QCash';
        break;
      case '/dashboard/detail-component':
        title = 'Detail Component';
        break;
      // case '/dashboard/distributed-trace':
      //   title = 'Distributed Trace';
      //   break;
      default:
        break;
    }

    return (
      <Box display={'flex'} gap={2}>
        {/* <button onClick={handleToggleSideNav} className="text-blue-400 hover:text-blue-600">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-10 w-10">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 5.25h16.5m-16.5 4.5h16.5m-16.5 4.5h16.5m-16.5 4.5h16.5" />
          </svg>
        </button> */}
        <Typography variant="h3" component="h3" color="white" className="content-center" sx={{ fontSize: titleFontSize }}>
          {title}
        </Typography>
      </Box>
    );
  };

  const handleSignOut = React.useCallback(async (): Promise<void> => {
    try {
      const { error } = await authClient.signOut();

      if (error) {
        logger.error('Sign out error', error);
        return;
      }

      await checkSession?.();
      nextRouter.push('/auth/sign-in');
    } catch (err) {
      logger.error('Sign out error', err);
    }
  }, [checkSession, nextRouter]);

  // Toggle User Details Dropdown
  const toggleUserDetails = () => {
    setIsUserDetailsOpen((prev) => {
      // Close the notification dropdown if it's open
      if (isNotifDetailsOpen) {
        setIsNotifDetailsOpen(false);
      }
      return !prev;
    });
  };

  // Toggle Notification Dropdown
  const toggleNotifDetails = () => {
    setIsNotifDetailsOpen((prev) => {
      // Close the user dropdown if it's open
      if (isUserDetailsOpen) {
        setIsUserDetailsOpen(false);
      }
      return !prev;
    });
  };

  // fetch notification data
  const fetchNotifications = async () => {
    try {
      const response = await GetNotificationList({
        page: 1,
        limit: 3,
      });

      if (response?.data) {
        const { rows } = response.data; // Assuming data.rows contains the notification data

        setNotifications(rows as Notification[]);
        setIsError(false);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  };

  // Close dropdowns if clicked outside
  const handleClickOutside = (event: MouseEvent) => {
    if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
      setIsNotifDetailsOpen(false);
    }
    if (userRef.current && !userRef.current.contains(event.target as Node)) {
      setIsUserDetailsOpen(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  useInterval(() => fetchNotifications(), 60000, true)

  React.useEffect(() => {
    document.addEventListener('mousedown', handleClickOutside);
    const username = localStorage.getItem('username');

    setUserInfo({
      name: username || 'Guest', // Fallback to Guest if username is unavailable
      avatar: '/assets/avatar.png',
      country: 'Indonesia',
      city: 'Jakarta',
      timezone: 'GTM-7',
    });

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const dashboards = [
    {
      id: 1,
      name: "BRIMO End to End",
      description: "Monitoring Anomaly yang terjadi pada Aplikasi BRimo",
      logo: '/assets/logo-brimo.png',
      link: '/dashboard'
    },
    {
      id: 2,
      name: "NDS End to End",
      description: "Monitoring Anomaly yang terjadi pada Aplikasi NDS",
      logo: '/assets/logo-nds.png',
      link: '/nds'
    },
    {
      id: 3,
      name: "BRISPOT End to End",
      description: "Monitoring Anomaly yang terjadi pada Aplikasi BRISPOT",
      logo: '/assets/logo-brispot.png',
      link: 'https://thor.bri.co.id/d/beb9e92b-16fc-438e-b8fb-8c78d9a04929/overview-brispot?orgId=1&theme=dark'
    },
    {
      id: 4,
      name: "ESB End to End",
      description: "Monitoring Anomaly yang terjadi pada Aplikasi ESB",
      logo: '/assets/dashboard/overview/logo-esb.png',
      link: 'https://thor.bri.co.id/d/ee57e589-c82e-4f7f-95a1-cab7cc1cd0e9/overview-esb-development-v2?orgId=1&theme=dark'
    },
    {
      id: 5,
      name: "QLola End to End",
      description: "Monitoring Anomaly yang terjadi pada Aplikasi QLola",
      logo: '/assets/dashboard/overview/logo-qlola.png',
      link: 'https://thor.bri.co.id/d/daa98cb0-d76a-41a7-95c8-9fdf73732268/overview-qlola?orgId=1&theme=dark'
    },
    {
      id: 6,
      name: "QCash End to End",
      description: "Monitoring Anomaly yang terjadi pada Aplikasi QCash",
      logo: '/assets/dashboard/overview/logo-qlola.png',
      // link: ''
      link: '/dashboard/overview-qcash-flow'
    },
    {
      id: 7,
      name: "BRILINK End to End",
      description: "Monitoring Anomaly yang terjadi pada Aplikasi BRILINK",
      logo: '/assets/dashboard/overview/Brilink.png',
      link: 'https://thor.bri.co.id/d/a1b6f0ba-9cf0-444b-9caa-d141b835adb1/overview-brilink?orgId=1&theme=dark'
    },
    {
      id: 8,
      name: "Merchant End to End",
      description: "Monitoring Anomaly yang terjadi pada Aplikasi Merchant",
      logo: '/assets/dashboard/overview/logo-merchant.png',
      link: 'https://thor.bri.co.id/d/dbd2ff1d-9634-4161-8b9d-79e71f74fde6/overview-merchant?orgId=1&theme=dark'
    }
    // Tambahkan dashboard lain sesuai kebutuhan
  ];

  const [selectedDashboard, setSelectedDashboard] = useState(dashboards[0]);
  const [isDashboardDropdownOpen, setIsDashboardDropdownOpen] = useState(false);
  const [searchDashboard, setSearchDashboard] = useState('');


  return (
    <React.Fragment>
      {isMaintenance && <div className="flex bg-[#D2363633] text-[#D23636] gap-[11px] p-4 rounded-md flex items-center justify-center">
        <div className='flex self-start'>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="size-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
          </svg>
        </div>
        <p className='text-md text-center'>We're performing system maintenance! The dashboard is still accessible but some features may be temporarily unavailable.</p>
      </div>}

      <Box
        component="header"
        sx={{
          backgroundColor: '#05061e',
          position: 'sticky',
          top: 0,
          zIndex: '99',
          paddingTop: 2,
          paddingBottom: 2,
          paddingRight: 4,
          paddingLeft: 4
        }}
      >
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', minHeight: '64px' }}>
          {renderOverviewStack()}

          <Stack sx={{ alignItems: 'center' }} direction="row" spacing={1}>
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setIsDashboardDropdownOpen((prev) => !prev)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  background: '#181F3A',
                  borderRadius: '12px',
                  padding: '12px 20px',
                  minWidth: '260px',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                <img src={selectedDashboard.logo} alt="" style={{ width: 32, height: 32, borderRadius: 8, marginRight: 12 }} />
                <div style={{ textAlign: 'left', flex: 1 }}>
                  <div style={{ fontSize: 12, color: '#AAB2C8' }}>Select Dashboard</div>
                  <div style={{ fontWeight: 600, color: '#fff' }}>{selectedDashboard.name}</div>
                </div>
                <svg width="20" height="20" fill="none" stroke="#fff"><path d="M6 8l4 4 4-4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
              {isDashboardDropdownOpen && (
                <>
                  <div
                    style={{
                      position: 'fixed',
                      top: 0, left: 0, right: 0, bottom: 0,
                      background: 'rgba(0,0,0,0.4)',
                      zIndex: 999
                    }}
                    onClick={() => setIsDashboardDropdownOpen(false)}
                  />
                  <div
                    style={{
                      position: 'fixed',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      background: '#181F3A',
                      borderRadius: 16,
                      boxShadow: '0 4px 24px rgba(0,0,0,0.2)',
                      zIndex: 1000,
                      minWidth: 700,
                      maxWidth: '90vw',
                      padding: 32
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
                      <div style={{ color: '#fff', fontWeight: 600, fontSize: 20 }}>Select Dashboard <span style={{ color: '#AAB2C8', fontWeight: 400 }}>({dashboards.length})</span></div>
                      <input
                        placeholder="Search Dashboard"
                        value={searchDashboard}
                        onChange={e => setSearchDashboard(e.target.value)}
                        style={{ width: 240, padding: 10, borderRadius: 8, border: '1px solid #2A3552', background: '#10162A', color: '#fff', fontSize: 15 }}
                      />
                    </div>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, 1fr)',
                      gap: 20,
                      maxHeight: 500,
                      overflowY: 'auto'
                    }}>
                      {dashboards
                        .filter(d =>
                          d.name.toLowerCase().includes(searchDashboard.toLowerCase()) ||
                          d.description.toLowerCase().includes(searchDashboard.toLowerCase())
                        )
                        .map((d) => (
                          <div style={{
                            background: '#232C4B',
                            borderRadius: 12,
                            padding: 24,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                            minWidth: 280,
                            minHeight: 180,
                            boxSizing: 'border-box',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                          }}>
                            <img src={d.logo} alt="" style={{ width: 45, height: 45, borderRadius: 10, background: '#232C4B', marginBottom: 12 }} />
                            <div style={{ color: '#fff', fontWeight: 700, fontSize: 18, textAlign: 'left', marginBottom: 4 }}>{d.name}</div>
                            <div style={{ color: '#AAB2C8', fontSize: 14, textAlign: 'left', marginBottom: 8 }}>{d.description}</div>
                            {d.id === 6 ? (
                              <button
                                disabled
                                style={{
                                  marginTop: 'auto',
                                  background: '#1A2038',
                                  color: '#4B5563',
                                  borderRadius: 8,
                                  padding: '10px 16px',
                                  textAlign: 'left',
                                  fontWeight: 600,
                                  display: 'inline-block',
                                  fontSize: 15,
                                  border: '1px solid #2A3552',
                                  outline: 'none',
                                  cursor: 'not-allowed',
                                  opacity: 0.5,
                                }}
                              >
                                Open Dashboard <span style={{ marginLeft: 8 }}>↗</span>
                              </button>
                            ) : (
                              <a
                                href={d.link}
                                target={d.link.startsWith('http') ? '_blank' : '_self'}
                                rel={d.link.startsWith('http') ? 'noopener noreferrer' : undefined}
                                style={{
                                  marginTop: 'auto',
                                  background: '#2A3552',
                                  color: '#fff',
                                  borderRadius: 8,
                                  padding: '10px 16px',
                                  textAlign: 'left',
                                  textDecoration: 'none',
                                  fontWeight: 600,
                                  display: 'inline-block',
                                  fontSize: 15,
                                  border: 'none',
                                  outline: 'none',
                                  cursor: 'pointer',
                                  transition: 'background 0.2s',
                                }}
                              >
                                Open Dashboard <span style={{ marginLeft: 8 }}>↗</span>
                              </a>
                            )}
                          </div>
                        ))}
                    </div>
                  </div>
                </>
              )}
            </div>
            {/* Notification Button */}
            <Button onClick={toggleNotifDetails} className="relative text-blue-400 hover:text-blue-600">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" className="w-10 h-10 stroke-current text-blue-600">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0M3.124 7.5A8.969 8.969 0 0 1 5.292 3m13.416 0a8.969 8.969 0 0 1 2.168 4.5" />
              </svg>
              {/* Small red dot for notification */}
              <span className="absolute top-1 right-1 w-3 h-3 bg-red-600 rounded-full"></span>
            </Button>


            <Button onClick={toggleUserDetails} className="text-white hover:text-gray-300">
              <div
                style={{
                  backgroundColor: '#32375c', // Gray background
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%', // Rounded circle
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <span style={{ color: 'white', fontSize: '18px', fontWeight: 'bold' }}>
                  {userInfo.name.charAt(0).toLowerCase()} {/* Display first letter */}
                </span>
              </div>
            </Button>

          </Stack>
        </Stack>
      </Box>

      {isUserDetailsOpen && (
        <Box
          ref={userRef}
          sx={{
            width: 'fit-content',
            alignSelf: 'flex-end',
            position: 'fixed',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            top: '96px',
            right: '16px',
            backgroundColor: '#081635',
            padding: '16px',
            border: '1px solid', // Border width
            borderColor: '#4B5563', // Tailwind's gray-600 color equivalent
            borderRadius: '8px', // Rounded corners
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)', // Shadow effect
            zIndex: 9999,
          }}

        >
          <Stack direction="column" gap={1} p={1}>
            <Typography variant="h6" component="h2" color="white">
              {userInfo.name}
            </Typography>
            <Typography variant="body2" component="p" color="#E5E7EB">
              {formattedDate}
            </Typography>
          </Stack>
          <Button onClick={handleSignOut} variant="contained" color="error">
            Log Out
          </Button>
        </Box>
      )}

      {isNotifDetailsOpen && (
        <div
          ref={notifRef}
          className="flex flex-col fixed w-fit right-4 self-end top-24 bg-[#081635] border border-gray-600 rounded-lg shadow-lg z-[99999]"
        >
          <div className="flex flex-col gap-4 p-4">
            {isLoading ? (
              <div className="text-white">Loading...</div>
            ) : notifications.length === 0 ? ( // Check if notifications array is empty
              <div className="text-[#E6EDF5] text-center text-sm">No data available.
              </div>
            ) : (
              notifications.slice(0, 5).map((notif, index) => (
                <div
                  key={index}
                  className="bg-[#1f2a48] p-4 rounded-lg flex flex-col gap-5"
                >
                  <div className="flex flex-row items-center justify-between gap-6">
                    <div>
                      <p className="text-white font-semibold">Anomaly Detected!</p>
                      <p className="text-gray-200 text-sm">{notif.timestamp}</p>
                    </div>
                    <span className="bg-red-600 text-white text-xs py-1 px-2 rounded-full">
                      {notif.source}
                    </span>
                  </div>
                  <div>
                    <p className="text-gray-300 text-sm">
                      <span className="text-yellow-500">
                        <span className="inline-block mr-1">⚠</span> Anomaly:
                      </span>{' '}
                      {notif.anomaly_description}
                    </p>
                    <p className="text-gray-300 text-sm">
                      <span className="text-gray-200">
                        <svg
                          className="w-4 h-4 inline-block mr-1 text-white"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M21 21l-6-6m2-5a7 7 0 1 0-14 0 7 7 0 0 0 14 0z"
                          />
                        </svg>
                        Identifier:
                      </span>{' '}
                      {`${notif.identifier} ${notif.fungsi !== "" ? "[" + notif.fungsi + "]" : ""} `}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="border-t border-gray-600">
            <Link
              href="/dashboard/anomaly-notification"
              passHref
              onClick={() => setIsNotifDetailsOpen(false)}
            >

              <button className="w-full text-[#E6EDF5] py-3 hover:bg-gray-800">
                View All Anomaly Data
              </button>
            </Link>
          </div>
        </div>
      )}

      <MobileNav
        onClose={() => {
          setOpenNav(false);
        }}
        open={openNav}
      />
    </React.Fragment >
  );
}
