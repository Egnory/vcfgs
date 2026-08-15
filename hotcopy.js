class HotCopy extends ComicSource {
  name = '烤贝'
  key = 'hotcopy'
  version = '1.0.0'
  minAppVersion = '1.6.0'
  url = 'https://cdn.jsdelivr.net/gh/CainSkylark/vcfgs/hotcopy.js'

  static defaultHotUrl = 'mapi.hotmangasd.com'
  static defaultCopyUrl = 'api.copy3000.com'
  static defaultQuality = '1500'
  static defaultRegion = '0'

  init = () => (this.author_path_word_dict = {})

  copyApi = async (url) =>
    await Network.get(`https://${this.loadSetting('copy_base_url') || HotCopy.defaultCopyUrl}/${url}`, {
      region: this.loadSetting('copy_region') || HotCopy.defaultRegion,
      version: '2026.06.22',
      platform: '1',
      webp: 1
    })

  hotApi = async (url, add = {}, body = null) => {
    let token = this.loadData('hot_token')
    return await Network[body ? 'post' : 'get'](
      `https://${this.loadSetting('hot_base_url') || HotCopy.defaultHotUrl}/${url}`,
      {
        Authorization: token ? `Token ${token}` : '',
        Accept: 'application/json',
        version: '2024.04.28',
        platform: '3',
        webp: '1',
        ...add
      },
      body
    )
  }

  parseComic(comic) {
    if (comic.comic) comic = comic.comic
    let tags = comic.theme ? comic.theme.map((tag) => tag.name.name) : []
    let author = Array.isArray(comic.author) && comic.author.length > 0 ? comic.author[0].name : null
    return { id: comic.path_word, title: comic.name, subTitle: author, cover: comic.cover, tags: tags, description: comic.datetime_updated }
  }

  account = {
    registerWebsite: 'https://www.manga2026.xyz/web/login/loginByAccount',
    logout: () => this.deleteData('hot_token'),
    login: async (account, pwd) => {
      let salt = randomInt(1000, 9999)
      let base64 = Convert.encodeBase64(Convert.encodeUtf8(`${pwd}-${salt}`))
      let res = await this.hotApi('api/v3/login', { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' }, `username=${account}&password=${base64}&salt=${salt}&source=Official&version=2.2.0&platform=3`)
      if (res.status !== 200) throw `Invalid Status Code ${res.status}`
      let data = JSON.parse(res.body)
      let token = data.results.token
      this.saveData('hot_token', token)
      return 'ok'
    }
  }

  explore = [
    {
      title: '烤贝',
      type: 'singlePageWithMultiPart',
      load: async () => {
        const response = await this.copyApi('api/v3/h5/homeIndex')
        const data = JSON.parse(response.body).results
        return {
          推荐: data.recComics.list.map(this.parseComic),
          热门: data.hotComics.map(this.parseComic),
          最新: data.newComics.map(this.parseComic),
          完结: data.finishComics.list.map(this.parseComic),
          今日排行: data.rankDayComics.list.map(this.parseComic),
          本周排行: data.rankWeekComics.list.map(this.parseComic),
          本月排行: data.rankMonthComics.list.map(this.parseComic)
        }
      }
    }
  ]

  static category_param_dict = {
    全部: '',
    愛情: 'aiqing',
    歡樂向: 'huanlexiang',
    冒險: 'maoxian',
    奇幻: 'qihuan',
    百合: 'baihe',
    校园: 'xiaoyuan',
    科幻: 'kehuan',
    東方: 'dongfang',
    耽美: 'danmei',
    生活: 'shenghuo',
    格鬥: 'gedou',
    轻小说: 'qingxiaoshuo',
    悬疑: 'xuanyi',
    其他: 'qita',
    神鬼: 'shengui',
    职场: 'zhichang',
    TL: 'teenslove',
    萌系: 'mengxi',
    治愈: 'zhiyu',
    長條: 'changtiao',
    四格: 'sige',
    节操: 'jiecao',
    舰娘: 'jianniang',
    竞技: 'jingji',
    搞笑: 'gaoxiao',
    伪娘: 'weiniang',
    热血: 'rexue',
    励志: 'lizhi',
    性转换: 'xingzhuanhuan',
    彩色: 'COLOR',
    後宮: 'hougong',
    美食: 'meishi',
    侦探: 'zhentan',
    AA: 'aa',
    音乐舞蹈: 'yinyuewudao',
    魔幻: 'mohuan',
    战争: 'zhanzheng',
    历史: 'lishi',
    异世界: 'yishijie',
    惊悚: 'jingsong',
    机战: 'jizhan',
    都市: 'dushi',
    穿越: 'chuanyue',
    恐怖: 'kongbu',
    C100: 'comiket100',
    重生: 'chongsheng',
    C99: 'comiket99',
    C101: 'comiket101',
    C97: 'comiket97',
    C96: 'comiket96',
    生存: 'shengcun',
    宅系: 'zhaixi',
    武侠: 'wuxia',
    C98: 'C98',
    C95: 'comiket95',
    FATE: 'fate',
    转生: 'zhuansheng',
    無修正: 'Uncensored',
    仙侠: 'xianxia',
    LoveLive: 'loveLive'
  }

  category = {
    title: '烤贝',
    parts: [
      { name: '排行', type: 'fixed', categories: ['排行'], categoryParams: ['ranking'], itemType: 'category' },
      { name: '标签', type: 'fixed', categories: Object.keys(HotCopy.category_param_dict), categoryParams: Object.values(HotCopy.category_param_dict), itemType: 'category' }
    ]
  }

  categoryComics = {
    load: async (category, param, options, page) => {
      let category_url
      if (category === '排行' || param === 'ranking') category_url = `api/v3/ranks?limit=30&offset=${(page - 1) * 30}&_update=true&type=1&audience_type=${options[0]}&date_type=${options[1]}`
      else {
        if (category !== undefined && category !== null) param = HotCopy.category_param_dict[category] || ''
        options = options.map((e) => e.replace('*', '-'))
        category_url = `api/v3/comics?limit=30&offset=${(page - 1) * 30}&ordering=${options[1]}&theme=${param}&top=${options[0]}`
      }
      const response = await this.copyApi(category_url)
      const data = JSON.parse(response.body)
      return { comics: data.results.list.map(this.parseComic), maxPage: (data.results.total - (data.results.total % 21)) / 21 + 1 }
    },
    optionList: [
      { options: ['-全部', 'japan-日漫', 'korea-韩漫', 'west-美漫', 'finish-已完结'], notShowWhen: null, showWhen: Object.keys(HotCopy.category_param_dict) },
      { options: ['*datetime_updated-时间倒序', 'datetime_updated-时间正序', '*popular-热度倒序', 'popular-热度正序'], notShowWhen: null, showWhen: Object.keys(HotCopy.category_param_dict) },
      { options: ['male-男频', 'female-女频'], notShowWhen: null, showWhen: ['排行'] },
      { options: ['day-上升最快', 'week-最近7天', 'month-最近30天', 'total-總榜單'], notShowWhen: null, showWhen: ['排行'] }
    ]
  }

  static searchApi = '/api/kb/web/searchb/comics'
  search = {
    load: async (keyword, options, page) => {
      let author
      if (keyword.startsWith('作者:')) author = keyword.substring('作者:'.length).trim()
      let res
      if (author && author in this.author_path_word_dict) {
        let path_word = encodeURIComponent(this.author_path_word_dict[author])
        const response = await this.copyApi(`api/v3/comics?limit=30&offset=${(page - 1) * 30}&ordering=-datetime_updated&author=${path_word}`)
        res = response
      } else {
        let q_type = ''
        if (options && options[0]) q_type = options[0]
        keyword = encodeURIComponent(keyword)
        const response = await this.hotApi(`api/v3/search/comic?limit=30&offset=${(page - 1) * 30}&q=${keyword}&q_type=${q_type}`)
        res = response
      }
      const data = JSON.parse(res.body)
      return { comics: data['results']['list'].map(this.parseComic), maxPage: (data['results']['total'] - (data['results']['total'] % 21)) / 21 + 1 }
    },
    optionList: [{ type: 'select', options: ['-全部', 'name-名称', 'author-作者', 'local-汉化组'], label: '搜索选项' }]
  }

  favorites = {
    multiFolder: false,
    addOrDelFavorite: async (comicId, folderId, isAdding) => {
      let is_collect = isAdding ? 1 : 0
      let token = this.loadData('hot_token')
      if (!token) throw '未登录，请先登录'
      let comicData = await this.hotApi(`api/v3/comic2/${comicId}?in_mainland=true&platform=3`)
      if (comicData.status !== 200) throw `Invalid status code: ${comicData.status}`
      let comic_id = JSON.parse(comicData.body).results.comic.uuid
      let res = await this.hotApi('api/v3/member/collect/comic', { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' }, `comic_id=${comic_id}&is_collect=${is_collect}&authorization=Token+${token}`)
      if (res.status === 401) throw `Login expired`
      if (res.status !== 200) throw `Invalid status code: ${res.status}`
      return 'ok'
    },
    loadComics: async (page, folder) => {
      let ordering = this.loadSetting('favorites_ordering') || '-datetime_updated'
      let res = await this.hotApi(`api/v3/member/collect/comics?limit=30&offset=${(page - 1) * 30}&free_type=1&ordering=${ordering}`)
      if (res.status === 401) throw `Login expired`
      if (res.status !== 200) throw `Invalid status code: ${res.status}`
      let data = JSON.parse(res.body)
      return { comics: data.results.list.map(this.parseComic), maxPage: (data.results.total - (data.results.total % 21)) / 21 + 1 }
    }
  }

  comic = {
    loadInfo: async (id) => {
      const comicRes = await this.hotApi(`api/v3/comic2/${id}?in_mainland=true&platform=3`)
      if (comicRes.status !== 200) throw new Error(`热辣详情加载失败: HTTP ${comicRes.status}`)

      const data = JSON.parse(comicRes.body)
      if (!data.results || !data.results.comic) throw new Error('漫画数据为空')
      const comicData = data.results.comic
      let getChapters = async (id, groups) => {
        let fetchSingle = async (id, path) => {
          const eps = new Map()
          const limit = 100
          let offset = 0

          while (true) {
            const res = await this.hotApi(`api/v3/comic/${id}/group/${path}/chapters?limit=${limit}&offset=${offset}`)
            if (res.status !== 200) throw new Error(`章节获取失败: HTTP ${res.status}`)
            const data = JSON.parse(res.body)
            data.results.list.forEach((e) => eps.set(e.uuid, `${e.name} ${e.datetime_created.replaceAll('-', '/')}`))
            offset += limit
            if (offset >= data.results.total) break
          }
          return eps
        }
        let keys = Object.keys(groups)
        let result = {}
        let futures = []
        for (let group of keys) futures.push((async () => (result[group] = await fetchSingle(id, groups[group].path_word)))())
        await Promise.all(futures)
        let sortedResult = new Map()
        for (let key of keys) sortedResult.set(groups[key].name, result[key])
        return sortedResult
      }

      const groups = data.results.groups
      const chapters = await getChapters(id, groups)

      let isFavorite = false
      try {
        const favRes = await this.hotApi(`api/v3/comic2/${id}/query`)
        const favData = JSON.parse(favRes.body)
        isFavorite = favData.results.collect != null
      } catch (_) { }

      let title = comicData.name
      let cover = comicData.cover
      let authors = comicData.author.map((e) => e.name)
      if (Object.keys(this.author_path_word_dict).length > 100) this.author_path_word_dict = {}
      comicData.author.forEach((e) => (this.author_path_word_dict[e.name] = e.path_word))
      let tags = comicData.theme.map((e) => e?.name).filter((name) => name !== undefined && name !== null)
      let updateTime = comicData.datetime_updated ? comicData.datetime_updated : ''
      let description = comicData.brief
      let status = comicData.status.display

      return {
        title: title,
        cover: cover,
        description: description,
        tags: { 作者: authors, 更新: [updateTime], 标签: tags, 状态: [status] },
        chapters: chapters,
        isFavorite: isFavorite,
        subId: comicData.uuid
      }
    },

    loadEp: async (comicId, epId) => {
      let res = await this.hotApi(`api/v3/comic/${comicId}/chapter/${epId}?platform=3&_update=true`)
      if (res.status === 210) throw new Error(`图片服务器频率限制 (210)`)
      if (res.status !== 200) throw new Error(`图片加载失败: HTTP ${res.status}`)

      const data = JSON.parse(res.body)
      let imagesUrls = data.results.chapter.contents.map((e) => e.url)
      let hdImagesUrls = imagesUrls.map((url) => url.replace(/\.jpg\.h\d+x\.jpg$/, `.jpg.h${this.loadSetting('hot_image_quality') || HotCopy.defaultQuality}x.jpg`))
      return { images: hdImagesUrls }
    },

    loadChapterComments: async (comicId, epId, page, replyTo) => {
      const res = await this.copyApi(`api/v3/roasts?chapter_id=${epId}&limit=20&offset=${(page - 1) * 20}`, false)
      const data = JSON.parse(res.body)
      let total = data.results.total
      return { maxPage: (total - (total % 20)) / 20 + 1, comments: data.results.list.map((e) => ({ userName: e.user_name, avatar: e.user_avatar, content: e.comment, time: e.create_at })) }
    },

    onClickTag: (namespace, tag) => {
      if (namespace === '标签') return { action: 'category', keyword: `${tag}`, param: null }
      if (namespace === '作者') return { action: 'search', keyword: `${namespace}:${tag}`, param: null }
      throw '未支持此类Tag检索'
    }
  }

  validator = '^(?!:\\/\\/)(?=.{1,253})([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\\.)+[a-zA-Z]{2,}$'
  settings = {
    copy_base_url: { title: '拷贝API', type: 'input', validator: this.validator, default: HotCopy.defaultCopyUrl },
    hot_base_url: { title: '热辣API', type: 'input', validator: this.validator, default: HotCopy.defaultHotUrl },
    copy_region: {
      title: 'CDN',
      type: 'select',
      options: [
        { value: '1', text: '大陆线路' },
        { value: '0', text: '海外线路' }
      ],
      default: HotCopy.defaultRegion
    },
    favorites_ordering: {
      title: '排序',
      type: 'select',
      options: [
        { value: '-datetime_updated', text: '更新时间' },
        { value: '-datetime_modifier', text: '收藏时间' },
        { value: '-datetime_browse', text: '阅读时间' }
      ],
      default: '-datetime_updated'
    },
    hot_image_quality: {
      title: '质量',
      type: 'select',
      options: [
        { value: '800', text: '低 (800)' },
        { value: '1200', text: '中 (1200)' },
        { value: '1500', text: '高 (1500)' }
      ],
      default: HotCopy.defaultQuality
    }
  }
}
