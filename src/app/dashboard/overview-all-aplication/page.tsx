import * as React from 'react'
import type { Metadata } from 'next'

import MainPageOverviewAllAplication from '@/components/dashboard/overview-all-aplication/main-page'

export const metadata = { title: `Overview All Aplication` } satisfies Metadata

export default function Page(): React.JSX.Element {
  return (
    <MainPageOverviewAllAplication />
  )
}
