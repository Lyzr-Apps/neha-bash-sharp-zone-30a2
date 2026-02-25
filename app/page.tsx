'use client'

import React, { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { FaBirthdayCake, FaGift, FaDownload } from 'react-icons/fa'
import { FiRefreshCw, FiImage, FiAlertCircle, FiLoader, FiInfo, FiCheck } from 'react-icons/fi'
import { GiPartyPopper } from 'react-icons/gi'
import { HiSparkles } from 'react-icons/hi2'

// ─── Constants ───────────────────────────────────────────────────────────────

const AGENT_ID = '699ec8f3dd80cdb173d3dd90'
const AGENT_NAME = 'Invitation Designer Agent'

const STYLE_OPTIONS = [
  'Fun & Colorful',
  'Elegant',
  'Minimalist',
  'Floral',
]

const SAMPLE_RESPONSE = {
  invitation_description: 'A vibrant and colorful birthday invitation featuring a playful design with balloons, confetti, and streamers. The invitation prominently displays the celebrant\'s name "Neha" in a bold, festive font at the center. Warm sunset colors of orange, coral, and gold create an inviting atmosphere.',
  design_elements: 'Colorful balloons, confetti burst pattern, golden streamers, festive border with polka dots, warm gradient background from coral to orange, playful typography with mixed fonts, party hat illustrations, and star accents throughout.',
  message: 'You are cordially invited to celebrate Neha\'s birthday! Join us for an evening of fun, laughter, and cake on 25th February at 4:30 PM at CorpComm Office. No Gifts. Only your attendance.',
}

const SAMPLE_IMAGE_URL = 'https://placehold.co/800x1000/F97316/FFFFFF?text=Neha%27s+Birthday+Invitation'

// ─── Types ───────────────────────────────────────────────────────────────────

interface InvitationResponse {
  invitation_description?: string
  design_elements?: string
  message?: string
}

type AppState = 'idle' | 'loading' | 'success' | 'error'

// ─── ErrorBoundary ───────────────────────────────────────────────────────────

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Markdown renderer ──────────────────────────────────────────────────────

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ─── Glass Card ──────────────────────────────────────────────────────────────

function GlassCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[0.875rem] border border-white/[0.18] bg-card/75 backdrop-blur-[16px] shadow-md ${className}`}>
      {children}
    </div>
  )
}

// ─── Skeleton shimmer for loading ────────────────────────────────────────────

function InvitationSkeleton({ celebrantName }: { celebrantName: string }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-3">
        <FiLoader className="h-5 w-5 animate-spin text-primary" />
        <span className="text-sm font-medium text-foreground">
          Designing {celebrantName || 'your'}&apos;s invitation...
        </span>
      </div>
      <div className="animate-pulse space-y-4">
        <div className="w-full aspect-[4/5] bg-muted rounded-[0.875rem]" />
        <div className="space-y-2">
          <div className="h-4 bg-muted rounded-lg w-3/4" />
          <div className="h-4 bg-muted rounded-lg w-1/2" />
          <div className="h-3 bg-muted rounded-lg w-5/6" />
        </div>
      </div>
    </div>
  )
}

// ─── Empty state ─────────────────────────────────────────────────────────────

function EmptyPreview() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-5">
        <FiImage className="h-9 w-9 text-primary" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">Your invitation will appear here</h3>
      <p className="text-sm text-muted-foreground max-w-[280px] leading-relaxed">
        Fill in the event details on the left and click &quot;Generate Invitation&quot; to create a beautiful birthday invitation.
      </p>
    </div>
  )
}

// ─── Error state ─────────────────────────────────────────────────────────────

function ErrorPreview({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
        <FiAlertCircle className="h-8 w-8 text-destructive" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">Something went wrong</h3>
      <p className="text-sm text-muted-foreground max-w-[300px] mb-5 leading-relaxed">{message}</p>
      <Button onClick={onRetry} variant="outline" className="gap-2">
        <FiRefreshCw className="h-4 w-4" />
        Try Again
      </Button>
    </div>
  )
}

// ─── Generated Invitation Display ────────────────────────────────────────────

function InvitationResult({
  imageUrl,
  responseData,
  celebrantName,
  onDownload,
  onRegenerate,
  downloading,
}: {
  imageUrl: string
  responseData: InvitationResponse
  celebrantName: string
  onDownload: () => void
  onRegenerate: () => void
  downloading: boolean
}) {
  const description = responseData?.invitation_description ?? ''
  const designElements = responseData?.design_elements ?? ''
  const invitationMessage = responseData?.message ?? ''

  return (
    <div className="space-y-5">
      {imageUrl && (
        <div className="rounded-[0.875rem] overflow-hidden shadow-lg border border-border/50">
          <img
            src={imageUrl}
            alt={`${celebrantName || 'Birthday'} invitation`}
            className="w-full h-auto object-contain"
          />
        </div>
      )}

      <div className="flex gap-3">
        <Button onClick={onDownload} disabled={downloading || !imageUrl} className="flex-1 gap-2">
          {downloading ? (
            <>
              <FiLoader className="h-4 w-4 animate-spin" />
              Downloading...
            </>
          ) : (
            <>
              <FaDownload className="h-4 w-4" />
              Download
            </>
          )}
        </Button>
        <Button onClick={onRegenerate} variant="outline" className="flex-1 gap-2">
          <FiRefreshCw className="h-4 w-4" />
          Regenerate
        </Button>
      </div>

      {(description || designElements || invitationMessage) && (
        <div className="space-y-4 pt-2">
          <Separator />

          {description && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <FiInfo className="h-4 w-4 text-primary" />
                <h4 className="text-sm font-semibold text-foreground">Description</h4>
              </div>
              <div className="text-muted-foreground">{renderMarkdown(description)}</div>
            </div>
          )}

          {designElements && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <HiSparkles className="h-4 w-4 text-primary" />
                <h4 className="text-sm font-semibold text-foreground">Design Elements</h4>
              </div>
              <div className="text-muted-foreground">{renderMarkdown(designElements)}</div>
            </div>
          )}

          {invitationMessage && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <FaGift className="h-4 w-4 text-primary" />
                <h4 className="text-sm font-semibold text-foreground">Invitation Message</h4>
              </div>
              <div className="text-muted-foreground">{renderMarkdown(invitationMessage)}</div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Agent Status Footer ─────────────────────────────────────────────────────

function AgentStatusFooter({ activeAgentId }: { activeAgentId: string | null }) {
  const isActive = activeAgentId === AGENT_ID
  return (
    <GlassCard className="p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-2.5 h-2.5 rounded-full ${isActive ? 'bg-primary animate-pulse' : 'bg-green-500'}`} />
          <div>
            <p className="text-sm font-medium text-foreground">{AGENT_NAME}</p>
            <p className="text-xs text-muted-foreground">Image generation agent</p>
          </div>
        </div>
        <Badge variant={isActive ? 'default' : 'secondary'} className="text-xs">
          {isActive ? 'Generating...' : 'Ready'}
        </Badge>
      </div>
    </GlassCard>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function Page() {
  // Form state
  const [formData, setFormData] = useState({
    celebrantName: 'Neha',
    eventDate: '25th February',
    eventTime: '4:30 PM',
    venue: 'CorpComm Office',
    specialNote: 'No Gifts. Only your attendance.',
    style: 'Fun & Colorful',
  })

  // App state
  const [appState, setAppState] = useState<AppState>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const [responseData, setResponseData] = useState<InvitationResponse>({})
  const [imageUrl, setImageUrl] = useState('')
  const [downloading, setDownloading] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showSampleData, setShowSampleData] = useState(false)

  // Build the message for the agent
  const buildMessage = () => {
    return `Create a ${formData.style} birthday party invitation for ${formData.celebrantName}.
Event Details:
- Celebrant: ${formData.celebrantName}
- Date: ${formData.eventDate}
- Time: ${formData.eventTime}
- Venue: ${formData.venue}
- Special Note: ${formData.specialNote}

Style: ${formData.style}
Please design a beautiful, festive invitation image with these details prominently displayed.`
  }

  // Generate invitation
  const handleGenerate = async () => {
    setAppState('loading')
    setErrorMessage('')
    setResponseData({})
    setImageUrl('')
    setActiveAgentId(AGENT_ID)

    try {
      const message = buildMessage()
      const result = await callAIAgent(message, AGENT_ID)

      if (result.success) {
        const agentData = result?.response?.result
        setResponseData({
          invitation_description: agentData?.invitation_description ?? '',
          design_elements: agentData?.design_elements ?? '',
          message: agentData?.message ?? '',
        })

        const artifactFiles = result?.module_outputs?.artifact_files
        if (Array.isArray(artifactFiles) && artifactFiles.length > 0) {
          setImageUrl(artifactFiles[0]?.file_url ?? '')
        }

        setAppState('success')
      } else {
        setErrorMessage(result?.error ?? 'Failed to generate invitation. Please try again.')
        setAppState('error')
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'An unexpected error occurred.')
      setAppState('error')
    } finally {
      setActiveAgentId(null)
    }
  }

  // Download image
  const handleDownload = async () => {
    const url = showSampleData && appState !== 'success' ? SAMPLE_IMAGE_URL : imageUrl
    if (!url) return

    setDownloading(true)
    try {
      const response = await fetch(url)
      const blob = await response.blob()
      const blobUrl = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = blobUrl
      a.download = `${formData.celebrantName || 'birthday'}-invitation.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(blobUrl)
    } catch {
      setErrorMessage('Failed to download the image. Please try right-clicking the image and saving it directly.')
    } finally {
      setDownloading(false)
    }
  }

  // Regenerate
  const handleRegenerate = () => {
    handleGenerate()
  }

  // Retry after error
  const handleRetry = () => {
    handleGenerate()
  }

  // Determine what to show in preview
  const displayState = showSampleData && appState === 'idle' ? 'sample' : appState
  const displayResponseData = displayState === 'sample' ? SAMPLE_RESPONSE : responseData
  const displayImageUrl = displayState === 'sample' ? SAMPLE_IMAGE_URL : imageUrl

  return (
    <ErrorBoundary>
      <div
        className="min-h-screen bg-background text-foreground font-sans"
        style={{
          backgroundImage: 'linear-gradient(135deg, hsl(30, 50%, 97%) 0%, hsl(20, 45%, 95%) 35%, hsl(40, 40%, 96%) 70%, hsl(15, 35%, 97%) 100%)',
          letterSpacing: '-0.01em',
          lineHeight: '1.55',
        }}
      >
        {/* ─── Header ─────────────────────────────────────────────── */}
        <header className="w-full border-b border-border/50 bg-card/50 backdrop-blur-[16px]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <FaBirthdayCake className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-semibold text-foreground tracking-tight">
                  Birthday Invitation Creator
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1.5">
                  <GiPartyPopper className="h-3.5 w-3.5 text-primary" />
                  Design beautiful invitations in seconds
                </p>
              </div>
            </div>

            {/* Sample Data Toggle */}
            <div className="flex items-center gap-2">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">
                Sample Data
              </Label>
              <Switch
                id="sample-toggle"
                checked={showSampleData}
                onCheckedChange={setShowSampleData}
              />
            </div>
          </div>
        </header>

        {/* ─── Main Content ───────────────────────────────────────── */}
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">

            {/* ─── Left: Event Details Form ────────────────────────── */}
            <GlassCard className="p-6 sm:p-7 h-fit">
              <div className="flex items-center gap-2.5 mb-6">
                <FaGift className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold text-foreground">Event Details</h2>
              </div>

              <div className="space-y-4">
                {/* Celebrant Name */}
                <div className="space-y-1.5">
                  <Label htmlFor="celebrant" className="text-sm font-medium">
                    Celebrant Name
                  </Label>
                  <Input
                    id="celebrant"
                    placeholder="Enter the celebrant's name"
                    value={formData.celebrantName}
                    onChange={(e) => setFormData(prev => ({ ...prev, celebrantName: e.target.value }))}
                    disabled={appState === 'loading'}
                    className="bg-background/50"
                  />
                </div>

                {/* Event Date */}
                <div className="space-y-1.5">
                  <Label htmlFor="date" className="text-sm font-medium">
                    Event Date
                  </Label>
                  <Input
                    id="date"
                    placeholder="e.g., 25th February"
                    value={formData.eventDate}
                    onChange={(e) => setFormData(prev => ({ ...prev, eventDate: e.target.value }))}
                    disabled={appState === 'loading'}
                    className="bg-background/50"
                  />
                </div>

                {/* Event Time */}
                <div className="space-y-1.5">
                  <Label htmlFor="time" className="text-sm font-medium">
                    Event Time
                  </Label>
                  <Input
                    id="time"
                    placeholder="e.g., 4:30 PM"
                    value={formData.eventTime}
                    onChange={(e) => setFormData(prev => ({ ...prev, eventTime: e.target.value }))}
                    disabled={appState === 'loading'}
                    className="bg-background/50"
                  />
                </div>

                {/* Venue */}
                <div className="space-y-1.5">
                  <Label htmlFor="venue" className="text-sm font-medium">
                    Venue
                  </Label>
                  <Input
                    id="venue"
                    placeholder="Enter the venue"
                    value={formData.venue}
                    onChange={(e) => setFormData(prev => ({ ...prev, venue: e.target.value }))}
                    disabled={appState === 'loading'}
                    className="bg-background/50"
                  />
                </div>

                {/* Special Note */}
                <div className="space-y-1.5">
                  <Label htmlFor="note" className="text-sm font-medium">
                    Special Note
                  </Label>
                  <Textarea
                    id="note"
                    placeholder="Any special message for guests..."
                    value={formData.specialNote}
                    onChange={(e) => setFormData(prev => ({ ...prev, specialNote: e.target.value }))}
                    disabled={appState === 'loading'}
                    rows={3}
                    className="bg-background/50 resize-none"
                  />
                </div>

                {/* Invitation Style */}
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium">
                    Invitation Style
                  </Label>
                  <Select
                    value={formData.style}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, style: value }))}
                    disabled={appState === 'loading'}
                  >
                    <SelectTrigger className="bg-background/50">
                      <SelectValue placeholder="Select a style" />
                    </SelectTrigger>
                    <SelectContent>
                      {STYLE_OPTIONS.map((style) => (
                        <SelectItem key={style} value={style}>
                          {style}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Generate Button */}
                <div className="pt-3">
                  <Button
                    onClick={handleGenerate}
                    disabled={appState === 'loading' || !formData.celebrantName.trim()}
                    className="w-full gap-2.5 h-11 text-sm font-semibold"
                    size="lg"
                  >
                    {appState === 'loading' ? (
                      <>
                        <FiLoader className="h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <HiSparkles className="h-4 w-4" />
                        Generate Invitation
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </GlassCard>

            {/* ─── Right: Invitation Preview ───────────────────────── */}
            <GlassCard className="p-6 sm:p-7">
              <div className="flex items-center gap-2.5 mb-6">
                <FiImage className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold text-foreground">Invitation Preview</h2>
                {(displayState === 'success' || displayState === 'sample') && (
                  <Badge variant="secondary" className="ml-auto text-xs gap-1">
                    <FiCheck className="h-3 w-3" />
                    {displayState === 'sample' ? 'Sample' : 'Generated'}
                  </Badge>
                )}
              </div>

              {/* Idle / Empty */}
              {displayState === 'idle' && <EmptyPreview />}

              {/* Loading */}
              {displayState === 'loading' && (
                <InvitationSkeleton celebrantName={formData.celebrantName} />
              )}

              {/* Error */}
              {displayState === 'error' && (
                <ErrorPreview message={errorMessage} onRetry={handleRetry} />
              )}

              {/* Success or Sample */}
              {(displayState === 'success' || displayState === 'sample') && (
                <InvitationResult
                  imageUrl={displayImageUrl}
                  responseData={displayResponseData}
                  celebrantName={formData.celebrantName}
                  onDownload={handleDownload}
                  onRegenerate={handleRegenerate}
                  downloading={downloading}
                />
              )}
            </GlassCard>
          </div>

          {/* ─── Agent Status Footer ───────────────────────────────── */}
          <div className="mt-8">
            <AgentStatusFooter activeAgentId={activeAgentId} />
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
