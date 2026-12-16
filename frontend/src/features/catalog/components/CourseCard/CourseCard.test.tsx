import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'

import { restoreSession } from '@/features/auth/store/authSlice'
import { makeStore } from '@/store'
import { signIn, withTestApi } from '@/test/api'
import { renderWithProviders } from '@/test/render'

import { MOCK_COURSES } from '@/test/fixtures/mockCourses'
import { MOCK_PRODUCTS } from '@/test/fixtures/mockProducts'
import { CourseCard } from './CourseCard'

const python = MOCK_COURSES.find((c) => c.id === 'crs_python')!
const ssc = MOCK_COURSES.find((c) => c.id === 'crs_ssc_cgl')!
const pythonPrice = MOCK_PRODUCTS.find((p) => p.id === 'prd_python')!.prices[0]!

describe('CourseCard', () => {
  withTestApi()
  beforeEach(() => sessionStorage.clear())

  it('links the title to the course page and shows the starting price', async () => {
    const store = makeStore()
    await store.dispatch(restoreSession())
    renderWithProviders(
      <CourseCard course={python} categoryName="Technology" fromPrice={pythonPrice} />,
      {
        store,
      },
    )
    expect(screen.getByRole('link', { name: python.title })).toHaveAttribute(
      'href',
      '/courses/python-for-absolute-beginners',
    )
    expect(screen.getByText('₹1,299')).toBeInTheDocument()
    expect(screen.getByText('Paid')).toBeInTheDocument()
  })

  it('shows "Owned" instead of the price when the user has access', async () => {
    const store = makeStore()
    await signIn(store, 'student')
    renderWithProviders(<CourseCard course={ssc} fromPrice={pythonPrice} />, { store })
    expect(screen.getByText(/^Owned · until/)).toBeInTheDocument()
    expect(screen.queryByText('₹1,299')).not.toBeInTheDocument()
  })

  it('marks free courses as downloadable, without a price or wishlist heart', async () => {
    const store = makeStore()
    await store.dispatch(restoreSession())
    const free = MOCK_COURSES.find((c) => c.id === 'crs_interview_basics')!
    renderWithProviders(<CourseCard course={free} />, { store })
    expect(screen.getByText('Free · download & print')).toBeInTheDocument()
    expect(screen.getByText(/Includes: Video · Document · PDF · Audio/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /wishlist/ })).not.toBeInTheDocument()
  })
})
