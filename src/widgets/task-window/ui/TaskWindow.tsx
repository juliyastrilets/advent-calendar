import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, CSSProperties, FormEvent } from 'react'
import type { DemoTask, QuizOption } from '../../../entities/advent-task'
import { BackButton } from '../../../shared/ui/back-button'
import albedoSprite from '../../../shared/assets/generated/albedo-sprite.png'
import paimonSprite from '../../../shared/assets/generated/paimon-sprite.png'
import ventiSprite from '../../../shared/assets/generated/venti-sprite.png'
import yaeMikoSprite from '../../../shared/assets/generated/yae-miko-sprite.png'
import snowflakePattern from '../../../shared/assets/generated/snowflake-pattern.svg'
import winterPopupFrame from './winter-popup-frame.png'
import styles from './TaskWindow.module.css'

interface TaskWindowProps {
  day: number
  task: DemoTask | null
  isCompleted: boolean
  onClose: () => void
  onComplete: (day: number, response?: string) => void
}

const fireworkColors = ['#fff8d6', '#ffd66e', '#ff9b52', '#f7e9a1', '#fff']
const fireworkBursts = [
  { x: 22, y: 30, delay: 0 },
  { x: 76, y: 38, delay: 0.18 },
  { x: 49, y: 67, delay: 0.36 },
]

function getSparkStyle(burstIndex: number, sparkIndex: number): CSSProperties {
  const angle = (sparkIndex / 12) * Math.PI * 2 + burstIndex * 0.17
  const distance = 30 + ((sparkIndex * 13 + burstIndex * 7) % 23)

  return {
    '--spark-x': `${Math.cos(angle) * distance}px`,
    '--spark-y': `${Math.sin(angle) * distance}px`,
    '--spark-color': fireworkColors[(sparkIndex + burstIndex) % fireworkColors.length],
    '--spark-delay': `${fireworkBursts[burstIndex].delay}s`,
  } as CSSProperties
}

function countWords(value: string): number {
  const trimmedValue = value.trim()
  return trimmedValue ? trimmedValue.split(/\s+/u).length : 0
}

export function TaskWindow({ day, isCompleted, onClose, onComplete, task }: TaskWindowProps) {
  const windowRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const submitTimerRef = useRef<number | null>(null)
  const [response, setResponse] = useState('')
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const [quizAnswers, setQuizAnswers] = useState<Record<number, QuizOption['key']>>({})
  const [hasWrongQuizAnswers, setHasWrongQuizAnswers] = useState(false)
  const [isCelebrating, setIsCelebrating] = useState(false)
  const responseWordCount = countWords(response)
  const missingRequiredWords =
    task?.requiredWords?.filter(
      (word) => !response.toLocaleLowerCase('ru-RU').includes(word.toLocaleLowerCase('ru-RU')),
    ) ?? []
  const hasExtendedContent = Boolean(
    task && (task.responseType !== 'text' || task.minWords !== undefined),
  )

  useEffect(
    () => () => {
      if (submitTimerRef.current !== null) window.clearTimeout(submitTimerRef.current)
    },
    [],
  )

  useEffect(() => {
    closeButtonRef.current?.focus()

    function keepFocusInside(event: KeyboardEvent) {
      if (event.key !== 'Tab' || !windowRef.current) return

      const focusableElements = windowRef.current.querySelectorAll<HTMLElement>(
        'button:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])',
      )
      const firstElement = focusableElements[0]
      const lastElement = focusableElements[focusableElements.length - 1]

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault()
        lastElement?.focus()
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault()
        firstElement?.focus()
      }
    }

    document.addEventListener('keydown', keepFocusInside)
    return () => document.removeEventListener('keydown', keepFocusInside)
  }, [])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!task || isCelebrating || isCompleted) return

    const celebrationDuration = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 350
      : 1750

    if (task.responseType === 'action') {
      setIsCelebrating(true)
      submitTimerRef.current = window.setTimeout(() => {
        onComplete(day)
      }, celebrationDuration)
      return
    }

    let submittedResponse = ''
    if (task.responseType === 'quiz' && task.quiz) {
      const hasAnsweredEveryQuestion = task.quiz.every((question) => quizAnswers[question.number])
      if (!hasAnsweredEveryQuestion) return

      const areAllAnswersCorrect = task.quiz.every(
        (question) => quizAnswers[question.number] === question.correctOption,
      )
      if (!areAllAnswersCorrect) {
        setHasWrongQuizAnswers(true)
        return
      }
      setHasWrongQuizAnswers(false)
      submittedResponse = task.quiz
        .map((question) => `${question.number}${quizAnswers[question.number]}`)
        .join(', ')
    } else {
      const isUploadTask =
        task.responseType === 'photo' || task.responseType === 'audio' || task.responseType === 'video'
      submittedResponse = isUploadTask ? uploadedFile?.name ?? '' : response.trim()
      if (
        task.responseType === 'text' &&
        ((task.minWords !== undefined && responseWordCount < task.minWords) ||
          (task.maxWords !== undefined && responseWordCount > task.maxWords) ||
          missingRequiredWords.length > 0)
      ) {
        return
      }
    }
    if (!submittedResponse) return

    if (task.responseType !== 'photo') setResponse(submittedResponse)
    setIsCelebrating(true)
    submitTimerRef.current = window.setTimeout(() => {
      onComplete(day, submittedResponse)
    }, celebrationDuration)
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    setUploadedFile(null)
    setFileError('')
    if (!file || !task) return

    const expectedType =
      task.responseType === 'audio' ? 'audio/' : task.responseType === 'video' ? 'video/' : 'image/'
    if (!file.type.startsWith(expectedType)) {
      setFileError(
        task.responseType === 'audio'
          ? 'Выбери аудиофайл.'
          : task.responseType === 'video'
            ? 'Выбери видеофайл.'
            : 'Выбери изображение.',
      )
      input.value = ''
      return
    }

    if (task.responseType !== 'audio' && task.responseType !== 'video') {
      setUploadedFile(file)
      return
    }

    const fileUrl = URL.createObjectURL(file)
    const media = task.responseType === 'audio' ? new Audio() : document.createElement('video')
    media.preload = 'metadata'
    media.onloadedmetadata = () => {
      URL.revokeObjectURL(fileUrl)
      if (!Number.isFinite(media.duration)) {
        setFileError(
          task.responseType === 'video'
            ? 'Не удалось определить длительность видео. Выбери другой файл.'
            : 'Не удалось определить длительность аудио. Выбери другой файл.',
        )
        input.value = ''
      } else if (media.duration > 60) {
        setFileError(
          task.responseType === 'video'
            ? 'Видео должно длиться не больше 60 секунд.'
            : 'Запись должна длиться не больше 60 секунд.',
        )
        input.value = ''
      } else {
        setUploadedFile(file)
      }
    }
    media.onerror = () => {
      URL.revokeObjectURL(fileUrl)
      setFileError(
        task.responseType === 'video'
          ? 'Не удалось открыть видеофайл. Выбери другой файл.'
          : 'Не удалось открыть аудиофайл. Выбери другой файл.',
      )
      input.value = ''
    }
    media.src = fileUrl
    media.load()
  }

  return (
    <div
      ref={windowRef}
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-title"
      aria-describedby="task-prompt"
    >
      <BackButton buttonRef={closeButtonRef} onClick={onClose} />

      <section
        className={`${styles.window} ${hasExtendedContent ? styles.extendedTaskWindow : ''}`}
      >
        <div className={styles.windowContent}>
          <div className={styles.letterOrnaments} aria-hidden="true" />
          <div className={styles.illustration}>
            <img
              src={
                task?.host === 'Альбедо'
                  ? albedoSprite
                  : task?.host === 'Венти'
                    ? ventiSprite
                    : task?.host === 'Яэ Мико'
                      ? yaeMikoSprite
                      : paimonSprite
              }
              alt={`${task?.host ?? 'Паймон'} представляет задание`}
            />
            <span>День {day}</span>
          </div>

          <div className={styles.copy}>
            <p className={styles.host}>Ведущий дня · {task?.host ?? 'Паймон'}</p>
            <h2 id="task-title">{task?.title ?? `Задание дня ${day}`}</h2>
            <p id="task-prompt" className={styles.prompt}>
              {task?.prompt ??
                'Содержимое этого дня появится после утверждения списка заданий. В этом тестовом проекте можно проверить открытие и повторный вход в окно.'}
            </p>
            {task ? (
              <form className={styles.responseForm} onSubmit={handleSubmit}>
                {isCompleted ? (
                  <p className={styles.completedMessage}>
                    {task.responseType === 'photo'
                      ? 'Фото отправлено.'
                      : task.responseType === 'audio'
                        ? 'Аудиозапись отправлена.'
                        : task.responseType === 'video'
                          ? 'Видео отправлено.'
                        : task.responseType === 'quiz'
                          ? 'Ответы отправлены.'
                          : 'Ответ отправлен.'}{' '}
                    Задание выполнено!
                  </p>
                ) : (
                  <>
                    {task.responseType === 'action' ? (
                      <button
                        className={styles.completeButton}
                        type="submit"
                        disabled={isCelebrating}
                      >
                        <span
                          className={`${styles.completeButtonSnowflakes} ${styles.completeButtonSnowflakesLeft}`}
                          aria-hidden="true"
                        >
                          <img src={snowflakePattern} alt="" />
                          <img src={snowflakePattern} alt="" />
                        </span>
                        <span className={styles.buttonLabel}>
                          <span className={styles.buttonStar} aria-hidden="true">✦</span>
                          Сделаю
                          <span className={styles.buttonStar} aria-hidden="true">✦</span>
                        </span>
                        <span
                          className={`${styles.completeButtonSnowflakes} ${styles.completeButtonSnowflakesRight}`}
                          aria-hidden="true"
                        >
                          <img src={snowflakePattern} alt="" />
                          <img src={snowflakePattern} alt="" />
                        </span>
                      </button>
                    ) : task.responseType === 'quiz' && task.quiz ? (
                      <div className={styles.quizFields}>
                        {task.quiz.map((question) => {
                          const selectedAnswer = quizAnswers[question.number]
                          const questionIsWrong =
                            hasWrongQuizAnswers && selectedAnswer !== question.correctOption

                          return (
                            <fieldset
                              className={styles.quizQuestion}
                              key={question.number}
                            >
                              <legend>
                                {question.number}. {question.prompt}
                              </legend>
                              {question.options.map((option) => {
                                const isSelected = selectedAnswer === option.key
                                const optionIsCorrect = isSelected && option.key === question.correctOption
                                const optionIsIncorrect = isSelected && questionIsWrong

                                return (
                                  <label
                                    className={`${styles.quizOption} ${optionIsCorrect ? styles.quizOptionCorrect : ''} ${optionIsIncorrect ? styles.quizOptionIncorrect : ''}`}
                                    key={option.key}
                                  >
                                    <input
                                      type="radio"
                                      name={`task-quiz-${question.number}`}
                                      value={option.key}
                                      checked={isSelected}
                                      onChange={() =>
                                        setQuizAnswers((currentAnswers) => ({
                                          ...currentAnswers,
                                          [question.number]: option.key,
                                        }))
                                      }
                                    />
                                    <span>{option.key}) {option.label}</span>
                                  </label>
                                )
                              })}
                            </fieldset>
                          )
                        })}
                        {hasWrongQuizAnswers && (
                          <p className={styles.quizFeedback} role="alert">
                            Не все ответы верны. Попробуй ещё раз!
                          </p>
                        )}
                      </div>
                    ) : task.responseType === 'photo' || task.responseType === 'audio' || task.responseType === 'video' ? (
                      <>
                        <label className={styles.responseLabel} htmlFor="task-file">
                          {task.responseType === 'audio'
                            ? 'Загрузи аудиозапись'
                            : task.responseType === 'video'
                              ? 'Загрузи видео'
                              : 'Загрузи фото'}
                        </label>
                        <label className={styles.fileUpload} htmlFor="task-file">
                          <span>
                            {uploadedFile?.name ??
                              (task.responseType === 'audio'
                                ? 'Выбрать аудиозапись (до 60 секунд)'
                                : task.responseType === 'video'
                                  ? 'Выбрать видео (до 60 секунд)'
                                  : 'Выбрать фотографию')}
                          </span>
                          <input
                            id="task-file"
                            className={styles.fileInput}
                            type="file"
                            accept={
                              task.responseType === 'audio'
                                ? 'audio/*'
                                : task.responseType === 'video'
                                  ? 'video/*'
                                  : 'image/*'
                            }
                            required
                            disabled={isCelebrating}
                            aria-describedby="task-prompt"
                            onChange={handleFileChange}
                          />
                        </label>
                        {fileError && <p className={styles.fileError} role="alert">{fileError}</p>}
                      </>
                    ) : (
                      <>
                        <label className={styles.responseLabel} htmlFor="task-response">
                          Твой ответ
                        </label>
                        <textarea
                          id="task-response"
                          className={`${styles.responseInput} ${task.minWords !== undefined ? styles.longResponseInput : ''}`}
                          value={response}
                          onChange={(event) => setResponse(event.target.value)}
                          placeholder={task.placeholder ?? 'Опиши свой зимний регион…'}
                          rows={task.minWords !== undefined ? 6 : 3}
                          required
                          disabled={isCelebrating}
                          aria-describedby="task-prompt"
                        />
                        {task.minWords !== undefined && task.maxWords !== undefined && (
                          <p className={styles.wordCount} aria-live="polite">
                            Слов: {responseWordCount} из {task.minWords}–{task.maxWords}
                          </p>
                        )}
                        {missingRequiredWords.length > 0 && response.trim() && (
                          <p className={styles.wordCount}>
                            Добавь обязательные слова: {missingRequiredWords.join(', ')}
                          </p>
                        )}
                      </>
                    )}
                    {task.responseType !== 'action' && (
                      <button
                        className={styles.completeButton}
                        type="submit"
                        disabled={
                          isCelebrating ||
                          (task.responseType === 'quiz' && task.quiz
                            ? task.quiz.some((question) => !quizAnswers[question.number])
                            : task.responseType === 'photo' || task.responseType === 'audio' || task.responseType === 'video'
                              ? !uploadedFile
                              : !response.trim() ||
                                (task.minWords !== undefined && responseWordCount < task.minWords) ||
                                (task.maxWords !== undefined && responseWordCount > task.maxWords) ||
                                missingRequiredWords.length > 0)
                        }
                      >
                      <span className={`${styles.completeButtonSnowflakes} ${styles.completeButtonSnowflakesLeft}`} aria-hidden="true">
                        <img src={snowflakePattern} alt="" />
                        <img src={snowflakePattern} alt="" />
                      </span>
                      <span className={styles.buttonLabel}>
                        <span className={styles.buttonStar} aria-hidden="true">✦</span>
                        {isCelebrating
                          ? task.responseType === 'audio'
                            ? 'Аудио отправляется…'
                            : task.responseType === 'video'
                              ? 'Видео отправляется…'
                            : task.responseType === 'photo'
                              ? 'Фото отправляется…'
                              : task.responseType === 'quiz' && hasWrongQuizAnswers
                                ? 'Проверить ещё раз'
                                : 'Ответ отправляется…'
                          : task.responseType === 'quiz' && hasWrongQuizAnswers
                            ? 'Попробовать ещё раз'
                            : 'Отправить'}
                        <span className={styles.buttonStar} aria-hidden="true">✦</span>
                      </span>
                      <span className={`${styles.completeButtonSnowflakes} ${styles.completeButtonSnowflakesRight}`} aria-hidden="true">
                        <img src={snowflakePattern} alt="" />
                        <img src={snowflakePattern} alt="" />
                      </span>
                      </button>
                    )}
                  </>
                )}
              </form>
            ) : (
              <>
                <p className={styles.draftLabel}>Демо-задание · содержание можно будет заменить</p>
                <button
                  className={styles.completeButton}
                  type="button"
                  disabled={isCompleted}
                  onClick={() => onComplete(day)}
                >
                  <span className={styles.buttonLabel}>
                    {isCompleted ? 'День выполнен' : 'Завершить задание (демо)'}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
        <img className={styles.frameOverlay} src={winterPopupFrame} alt="" aria-hidden="true" />
        {isCelebrating && (
          <div className={styles.fireworks} aria-hidden="true">
            {fireworkBursts.map((burst, burstIndex) => (
              <span
                className={styles.fireworkBurst}
                key={`${burst.x}-${burst.y}`}
                style={{ left: `${burst.x}%`, top: `${burst.y}%` }}
              >
                {Array.from({ length: 12 }, (_, sparkIndex) => (
                  <i
                    className={styles.spark}
                    key={sparkIndex}
                    style={getSparkStyle(burstIndex, sparkIndex)}
                  />
                ))}
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
