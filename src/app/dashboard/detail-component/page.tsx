import * as React from 'react'
import type { Metadata } from 'next'

import MainPageDetailComponent from '@/components/dashboard/detail-component/main-page'

export const metadata: Metadata = { title: `Detail Component` }

export default function Page(): React.JSX.Element {
  return (
    <MainPageDetailComponent />
  )
}

