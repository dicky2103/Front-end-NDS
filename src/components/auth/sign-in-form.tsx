'use client';

import { useCallback, useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';

import { useUser } from '@/hooks/use-user';
import { LoginSchema, LoginValues } from '@/modules/schemas';
import { LoginUsecase } from '@/modules/usecases/auth';
import { handleError } from '@/lib/error-handler';
import { Eye, EyeOff } from 'react-feather';
import PersonIcon from '../system/Icon/PersonIcon';
import LockIcon from '../system/Icon/LockIcon';

export function SignInForm() {
  const router = useRouter();
  const { checkSession } = useUser();
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isPending, setIsPending] = useState<boolean>(false);
  // const [showDashboardPopup, setShowDashboardPopup] = useState(false); // DISABLED
  // const popupRef = useRef<HTMLDivElement | null>(null); // DISABLED

  // Dashboard data - DISABLED
  // const dashboards = [
  //   {
  //     id: 1,
  //     name: "BRIMO End to End",
  //     description: "Monitoring Anomaly yang terjadi pada Aplikasi BRimo",
  //     logo: '/assets/logo-brimo.png',
  //     link: '/dashboard'
  //   },
  //   {
  //     id: 2,
  //     name: "NDS End to End",
  //     description: "Monitoring Anomaly yang terjadi pada Aplikasi NDS",
  //     logo: '/assets/logo-nds.png',
  //     link: 'https://thor.bri.co.id/d/a3c4c89e-573d-4391-9721-bde6bb3956a0/overview-nds?orgId=1'
  //   },
  //   {
  //     id: 3,
  //     name: "BRISPOT End to End",
  //     description: "Monitoring Anomaly yang terjadi pada Aplikasi BRISPOT",
  //     logo: '/assets/logo-brispot.png',
  //     link: 'https://thor.bri.co.id/d/beb9e92b-16fc-438e-b8fb-8c78d9a04929/overview-brispot?orgId=1'
  //   },
  //   // Tambahkan dashboard lain sesuai kebutuhan
  // ];
  // const [searchDashboard, setSearchDashboard] = useState(''); // DISABLED

  // Close popup on click outside - DISABLED
  // useEffect(() => {
  //   function handleClickOutside(event: MouseEvent) {
  //     if (popupRef.current && !popupRef.current.contains(event.target as Node)) {
  //       setShowDashboardPopup(false);
  //     }
  //   }
  //   if (showDashboardPopup) {
  //     document.removeEventListener('mousedown', handleClickOutside);
  //   }
  //   return () => {
  //     document.removeEventListener('mousedown', handleClickOutside);
  //   };
  // }, [showDashboardPopup]);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginValues>({
    mode: 'onChange',
    defaultValues: {
      pernr: '',
      password: '',
    },
    resolver: zodResolver(LoginSchema),
  });

  const onSubmit = useCallback(
    async (values: LoginValues): Promise<void> => {
      setIsPending(true);

      try {
        await LoginUsecase(values); // Perform login
        await checkSession?.(); // Check session after successful login
        // setShowDashboardPopup(true); // DISABLED: Popup dashboard selection
        // Redirect langsung ke dashboard utama setelah login
        router.push('/dashboard/overview-all-aplication');
      } catch (error) {
        const errString = handleError(error);
        setError('root', { type: 'server', message: errString }); // Display server error
      } finally {
        setIsPending(false); // Reset loading state
      }
    },
    [checkSession, router]
  );

  return (
    <div className="flex flex-col gap-[25px]">
      {/* POPUP DASHBOARD SELECTOR - DISABLED
      {showDashboardPopup && (
        <>
          <div
            style={{
              position: 'fixed',
              top: 0, left: 0, right: 0, bottom: 0,
              background: 'rgba(0,0,0,0.4)',
              zIndex: 999
            }}
          />
          <div
            ref={popupRef}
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
                  <div key={d.id} style={{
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
                    <button
                      onClick={() => {
                        if (d.link.startsWith('/')) {
                          router.push(d.link); // Internal redirect
                        } else {
                          window.open(d.link, '_self', 'noopener,noreferrer'); // External linkad
                        }
                      }}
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
                      Open Dashboard <span style={{marginLeft: 8}}>↗</span>
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </>
      )}
      */}
      {/* END POPUP - DISABLED */}
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-[25px]">
        <div className="flex flex-col gap-[10px]">
          <h2 className="text-white font-semibold text-lg">Welcome to OpsVision! 👋🏻</h2>
          <p className="text-white text-sm">Please sign-in to your account</p>
          {errors.root && <div className="text-red-500">{errors.root.message}</div>}
        </div>

        <div className="flex flex-col gap-[25px]">
          <div className="flex flex-col gap-[25px]">
            <Controller
              control={control}
              name="pernr"
              render={({ field }) => (
                <div className="flex flex-col gap-[7px]">
                  <label htmlFor="pernr" className="text-white text-sm">
                    Personal Number
                  </label>
                  <div className="relative">
                    <PersonIcon className="absolute left-2 top-1/2 transform -translate-y-1/2 text-white" />
                    <input
                      {...field}
                      id="pernr"
                      placeholder="Input your personal number..."
                      type="text"
                      className={`w-full p-3 pl-8 text-white bg-transparent rounded-md ${errors.pernr ? 'border-2 border-red-500' : 'border-2 border-gray-500'} focus:outline-none focus:ring-2 focus:ring-blue-500`}
                      style={{ borderWidth: '2px', borderColor: errors.pernr ? '#D23636' : '#848AB0' }}
                    />
                  </div>
                  {errors.pernr && (
                    <div className="text-red-500 text-xs">{errors.pernr.message || 'Personal number is required'}</div>
                  )}
                </div>
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field }) => (
                <div className="flex flex-col gap-[7px]">
                  <label htmlFor="password" className="text-white text-sm">
                    Password
                  </label>
                  <div className="relative">
                    <LockIcon className="absolute left-2 top-1/2 transform -translate-y-1/2 text-white" />
                    <input
                      {...field}
                      id="password"
                      placeholder="Input your password..."
                      type={showPassword ? 'text' : 'password'}
                      style={{ borderWidth: '2px', borderColor: errors.pernr ? '#D23636' : '#848AB0' }}
                      className={`w-full p-3 pl-8 text-white bg-transparent border ${errors.password ? 'border-red-500' : 'border-gray-500'} rounded-md`}
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2 top-1/2 transform -translate-y-1/2 text-white"
                    >
                      {showPassword ? <Eye color="white" size={15} /> : <EyeOff color="white" size={15} />}
                    </button>
                  </div>
                  {errors.password && (
                    <div className="text-red-500 text-xs">{errors.password.message || 'Password is required'}</div>
                  )}
                </div>
              )}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full py-3 bg-gradient-to-r from-[#306BFF] to-[#083EC6] text-white rounded-md"
        >
          {isPending ? <span>Signing in<span className="dot-animation"></span></span> : 'Sign In'}
        </button>
      </form>
    </div>
  );
}
