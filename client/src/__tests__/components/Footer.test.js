import { render, screen } from '@testing-library/react'
import Footer from '@/components/Footer'
import { SOCIAL_MEDIA_LINKS } from '@/lib/socialMediaLinks'
import { CAREERS_FORM_URL } from '@/lib/constants'
import { APP_VERSION } from '@/lib/appVersion'

describe('Footer', () => {
  it('renders footer with company name', () => {
    render(<Footer />)
    expect(screen.getByText('Wild Bean Coffee')).toBeInTheDocument()
  })

  it('renders current year in copyright', () => {
    render(<Footer />)
    const currentYear = new Date().getFullYear()
    expect(screen.getByText(new RegExp(currentYear.toString()))).toBeInTheDocument()
  })

  it('renders app version', () => {
    render(<Footer />)
    expect(screen.getByText(`v${APP_VERSION}`)).toBeInTheDocument()
  })

  it('renders all quick links', () => {
    render(<Footer />)
    expect(screen.getByText('Shop Coffee Beans')).toBeInTheDocument()
    expect(screen.getByText('Menu')).toBeInTheDocument()
    expect(screen.getByText('Location & Hours')).toBeInTheDocument()
    expect(screen.getByText('Order Online')).toBeInTheDocument()
    expect(screen.getByText('Careers')).toBeInTheDocument()
  })

  it('renders contact section', () => {
    render(<Footer />)
    expect(screen.getByText("1532 Rockville Pike, Rockville, MD 20852")).toBeInTheDocument();
    expect(screen.getByText("Mon–Sat 7 AM–6 PM, Sun 8 AM–6 PM")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cookie Policy" })).toHaveAttribute("href", "/privacy#cookies");
    expect(screen.getByRole("link", { name: "Accessibility" })).toHaveAttribute("href", "/accessibility");
    expect(screen.getByText(/Opens a Google Form/)).toBeInTheDocument();
  })

  it('has correct link hrefs', () => {
    render(<Footer />)
    expect(screen.getByText('Shop Coffee Beans').closest('a')).toHaveAttribute('href', '/shop')
    expect(screen.getByText('Menu').closest('a')).toHaveAttribute('href', '/menu')
    expect(screen.getByText('Location & Hours').closest('a')).toHaveAttribute('href', '/location')
    expect(screen.getByText('Order Online').closest('a')).toHaveAttribute('href', '/order')
    const careersLink = screen.getByText('Careers').closest('a')
    expect(careersLink).toHaveAttribute('href', CAREERS_FORM_URL)
    expect(careersLink).toHaveAttribute('target', '_blank')
    expect(careersLink).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('renders social media links', () => {
    render(<Footer />)
    const instagramLink = screen.getByLabelText('Follow us on Instagram')
    const facebookLink = screen.getByLabelText('Follow us on Facebook')
    const tiktokLink = screen.getByLabelText('Follow us on TikTok')
    expect(instagramLink).toBeInTheDocument()
    expect(facebookLink).toBeInTheDocument()
    expect(tiktokLink).toBeInTheDocument()
    expect(instagramLink).toHaveAttribute('href', SOCIAL_MEDIA_LINKS.instagram)
    expect(facebookLink).toHaveAttribute('href', SOCIAL_MEDIA_LINKS.facebook)
    expect(tiktokLink).toHaveAttribute('href', SOCIAL_MEDIA_LINKS.tiktok)
  })
})

