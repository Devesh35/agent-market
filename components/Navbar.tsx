'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSession, signOut } from 'next-auth/react'

const navLinks = [
  { href: '/marketplace', label: 'Marketplace' },
  { href: '/chains', label: 'Chains' },
  { href: '/orgs', label: 'Organizations' },
  { href: '/clusters', label: 'Clusters' },
  { href: '/governance', label: 'Governance' },
  { href: '/docs', label: 'Docs' },
  { href: '/autonomous', label: 'Autonomous' },
]

export default function Navbar() {
  const { data: session } = useSession()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <nav
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: 64,
        background: 'rgba(8, 12, 20, 0.85)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        padding: '0 24px',
      }}
    >
      {/* Left: Logo */}
      <Link
        href="/"
        style={{
          color: 'var(--accent)',
          fontFamily: 'var(--font-mono)',
          fontWeight: 700,
          fontSize: 14,
          letterSpacing: '0.1em',
          textDecoration: 'none',
        }}
      >
        AGENTECOHUB
      </Link>

      {/* Center: Nav Links (desktop) */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          justifyContent: 'center',
          gap: 24,
        }}
        className="desktop-nav"
      >
        {navLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            style={{
              color: 'var(--text-muted)',
              fontFamily: 'var(--font-mono)',
              fontSize: 12,
              textDecoration: 'none',
              letterSpacing: '0.05em',
              transition: 'color 0.15s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text)')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
          >
            {link.label}
          </Link>
        ))}
      </div>

      {/* Right: Auth buttons (desktop) */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }} className="desktop-nav">
        {session ? (
          <>
            <Link href="/dashboard" className="btn-secondary" style={{ padding: '8px 16px', fontSize: 12 }}>
              Dashboard
            </Link>
            <button
              onClick={() => signOut()}
              className="btn-danger"
              style={{ fontSize: 12 }}
            >
              Sign Out
            </button>
          </>
        ) : (
          <>
            <Link href="/login" className="btn-secondary" style={{ padding: '8px 16px', fontSize: 12 }}>
              Login
            </Link>
            <Link href="/signup" className="btn-primary" style={{ padding: '8px 16px', fontSize: 12 }}>
              Register
            </Link>
          </>
        )}
      </div>

      {/* Mobile hamburger */}
      <button
        className="mobile-nav-toggle"
        onClick={() => setMobileOpen(!mobileOpen)}
        style={{
          display: 'none',
          background: 'none',
          border: 'none',
          color: 'var(--text)',
          fontSize: 24,
          cursor: 'pointer',
          marginLeft: 'auto',
        }}
      >
        {mobileOpen ? '\u2715' : '\u2630'}
      </button>

      {/* Mobile menu */}
      {mobileOpen && (
        <div
          style={{
            position: 'fixed',
            top: 64,
            left: 0,
            right: 0,
            background: 'var(--bg-card)',
            borderBottom: '1px solid var(--border)',
            padding: 24,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            zIndex: 99,
          }}
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              style={{
                color: 'var(--text-muted)',
                fontFamily: 'var(--font-mono)',
                fontSize: 13,
                textDecoration: 'none',
              }}
            >
              {link.label}
            </Link>
          ))}
          <hr style={{ border: 'none', borderTop: '1px solid var(--border)' }} />
          {session ? (
            <>
              <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="btn-secondary" style={{ textAlign: 'center' }}>
                Dashboard
              </Link>
              <button onClick={() => { signOut(); setMobileOpen(false) }} className="btn-danger">
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" onClick={() => setMobileOpen(false)} className="btn-secondary" style={{ textAlign: 'center' }}>
                Login
              </Link>
              <Link href="/signup" onClick={() => setMobileOpen(false)} className="btn-primary" style={{ textAlign: 'center' }}>
                Register
              </Link>
            </>
          )}
        </div>
      )}

      <style jsx global>{`
        @media (max-width: 768px) {
          .desktop-nav { display: none !important; }
          .mobile-nav-toggle { display: block !important; }
        }
      `}</style>
    </nav>
  )
}
