export interface TruthOrDareCard {
  id: string
  type: 'truth' | 'dare'
  prompt: string
}

export const TRUTH_CARDS: TruthOrDareCard[] = [
  { id: 't-1', type: 'truth', prompt: '老實說，最近有哪一個瞬間讓你突然覺得「還好有你在」？' },
  { id: 't-2', type: 'truth', prompt: '如果明天可以毫無顧忌請假一天，你最想拉我一起去哪裡做什麼？' },
  { id: 't-3', type: 'truth', prompt: '你覺得我身上有一個我自己可能沒發現、但你其實很喜歡的習慣是什麼？' },
  { id: 't-4', type: 'truth', prompt: '最近壓力最大的事是什麼？有什麼是我可以幫上忙、或單純陪你做的？' },
  { id: 't-5', type: 'truth', prompt: '說一件你最近偷偷想吃、但一直還沒去吃的口袋名單美食！' },
  { id: 't-6', type: 'truth', prompt: '在我們一起去過的地方裡，哪一次的回憶最常突然浮現在你腦海？' },
  { id: 't-7', type: 'truth', prompt: '如果我們今年一定要一起完成一件有點任性的小事，你會選什麼？' },
  { id: 't-8', type: 'truth', prompt: '老實招來，你手機裡最近一張跟我們有關的照片是什麼時候拍的？' },
  { id: 't-9', type: 'truth', prompt: '如果可以幫我們兩個的相處模式取一個電影劇名，你會取什麼？' },
  { id: 't-10', type: 'truth', prompt: '有沒有一件你以前以為自己不會喜歡、但認識我之後才開始喜歡的事？' },
  { id: 't-11', type: 'truth', prompt: '當你累到不想說話的時候，你最希望我怎麼陪在你身邊？' },
  { id: 't-12', type: 'truth', prompt: '如果中了小樂透 10 萬元且規定三天內花完，你會怎麼安排我們的行程？' },
  { id: 't-13', type: 'truth', prompt: '說一個你覺得我們兩個人最反差萌的地方！' },
  { id: 't-14', type: 'truth', prompt: '最近有哪句話你想跟我說，但忙著忙著就忘記開口了？' },
  { id: 't-15', type: 'truth', prompt: '如果你能偷看我心裡的一個想法 10 秒鐘，你最想知道什麼？' },
  { id: 't-16', type: 'truth', prompt: '想像五年後的某個週末早晨，你希望我們正在過什麼樣的生活？' },
  { id: 't-17', type: 'truth', prompt: '你覺得自己最近做得最好的一件小事是什麼？讓我順便誇誇你！' },
  { id: 't-18', type: 'truth', prompt: '如果要選一首歌代表我們最近的狀態，你會點哪一首？' },
  { id: 't-19', type: 'truth', prompt: '老實說，這週有沒有哪一天你其實超想翹掉目標直接開躺？' },
  { id: 't-20', type: 'truth', prompt: '我們之間有哪個只有兩個人懂的梗，讓你每次想到還是會笑出來？' }
]

export const DARE_CARDS: TruthOrDareCard[] = [
  { id: 'd-1', type: 'dare', prompt: '立刻拍一張「你現在眼前看到的畫面」傳給我，不准先整理桌面！' },
  { id: 'd-2', type: 'dare', prompt: '現在傳一段 5 秒以內的語音給我，說一句今天還沒說出口的稱讚。' },
  { id: 'd-3', type: 'dare', prompt: '從你手機相簿裡挑一張最近覺得可愛、搞笑或療癒的照片傳給我！' },
  { id: 'd-4', type: 'dare', prompt: '現在立刻去喝一大杯水並做 10 秒伸展，完成後回傳一張比讚照。' },
  { id: 'd-5', type: 'dare', prompt: '用三個完全不相關的詞，即興幫我寫一句今天的專屬加油口號！' },
  { id: 'd-6', type: 'dare', prompt: '現在點一首你正在聽或突然想到的歌，把歌名跟連結傳給我一起聽。' },
  { id: 'd-7', type: 'dare', prompt: '用 10 個字以內，誇獎我一個你今天（或這週）注意到的優點！' },
  { id: 'd-8', type: 'dare', prompt: '現在抬頭看窗外或天花板 15 秒放空，然後告訴我你腦中第一個飄過的念頭。' },
  { id: 'd-9', type: 'dare', prompt: '挑一張你覺得最像我今天的貼圖，立刻在 LINE 傳給我！' },
  { id: 'd-10', type: 'dare', prompt: '現在幫我們下次見面想一個「5 分鐘內就能完成的迷你約會提案」。' },
  { id: 'd-11', type: 'dare', prompt: '打開你的美食收藏或地圖，立刻丟一家你最想帶我去吃的店給我！' },
  { id: 'd-12', type: 'dare', prompt: '模仿一個我平常講話最常出現的語助詞或口頭禪，寫成一句話傳給我。' },
  { id: 'd-13', type: 'dare', prompt: '現在找身邊離你最近的一個藍色或綠色物品，幫它取一個名字回報給我。' },
  { id: 'd-14', type: 'dare', prompt: '說出你今天吃過最喜歡的一口食物，並幫它打 1 到 10 分！' },
  { id: 'd-15', type: 'dare', prompt: '現在給我出一個今晚睡前只要 1 分鐘就能完成的溫柔小任務。' },
  { id: 'd-16', type: 'dare', prompt: '用一句話預告你下一次達成階段目標時，最想怎麼犒賞自己！' },
  { id: 'd-17', type: 'dare', prompt: '翻到我們聊天紀錄裡隨便往回滑三下，截圖或複製一句讓你會心一笑的對話。' },
  { id: 'd-18', type: 'dare', prompt: '現在對著空氣深呼吸三次，然後回傳一個代表你現在電量百分比的數字（0–100%）。' },
  { id: 'd-19', type: 'dare', prompt: '寫下一件你明天最期待的小事，哪怕只是「早上要喝一杯冰拿鐵」也可以！' },
  { id: 'd-20', type: 'dare', prompt: '立刻發一張「限時點歌券」或「下次見面先抱 10 秒券」口頭承諾給我！' }
]
