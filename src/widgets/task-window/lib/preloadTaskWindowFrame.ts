import winterPopupFrame from '../ui/winter-popup-frame.png'

export function preloadTaskWindowFrame() {
  const image = new Image()
  image.fetchPriority = 'low'
  image.src = winterPopupFrame
}
