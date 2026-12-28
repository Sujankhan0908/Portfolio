import { useCallback, useState } from 'react'
import SkyIslandsGame from './game/SkyIslandsGame.jsx'
import ScrollPortfolio from './portfolio/ScrollPortfolio.jsx'

export default function App() {
  const [view, setView] = useState('portfolio')
  const [skipIntro, setSkipIntro] = useState(false)

  const openPortfolio = useCallback(() => {
    setSkipIntro(true)
    setView('portfolio')
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  const openGame = useCallback(() => {
    setView('game')
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  return view === 'game' ? (
    <SkyIslandsGame onSkip={openPortfolio} />
  ) : (
    <ScrollPortfolio onOpenGame={openGame} skipIntro={skipIntro} />
  )
}
