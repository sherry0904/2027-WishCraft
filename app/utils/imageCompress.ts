/**
 * 將手機選取的照片在前端直接壓縮成 WebP（長邊 1080px、品質 0.78，約 80~150KB）
 * 1 GB 免費 Storage 可存超過 7,000~10,000 張生活照
 */
export function compressImageToWebP(file: File, maxDim = 1080, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('無法讀取照片'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('圖片格式不支援'))
      img.onload = () => {
        let { width, height } = img
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width)
            width = maxDim
          } else {
            width = Math.round((width * maxDim) / height)
            height = maxDim
          }
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('瀏覽器不支援圖片壓縮'))
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        const webpUrl = canvas.toDataURL('image/webp', quality)
        resolve(webpUrl)
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}
