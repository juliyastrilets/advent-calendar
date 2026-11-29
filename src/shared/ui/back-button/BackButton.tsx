import type { Ref } from 'react'
import backArrow from '../../assets/generated/back-arrow-icon.png'
import styles from './BackButton.module.css'

interface BackButtonProps {
  buttonRef?: Ref<HTMLButtonElement>
  onClick: () => void
}

export function BackButton({ buttonRef, onClick }: BackButtonProps) {
  return (
    <button
      ref={buttonRef}
      className={styles.button}
      type="button"
      aria-label="Назад"
      onClick={onClick}
    >
      <img className={styles.icon} src={backArrow} alt="" />
    </button>
  )
}
