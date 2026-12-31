// 编辑站名、介绍、联系方式和网站简介后，运行 npm run build。
export const site = {
  name: "S1N1STER",
  about:
    "欢迎来到我的像素桌面。\n这里收集着我做的小网站，\n也给下一个灵感留了位置。",
  email: "aka7s1n1ster@gmail.com",
  contacts: [
    {
      label: "Instagram",
      url: "https://www.instagram.com/7godisme?hvrq=MTNibGZudWEwMG82aw%3D%3D&utm_source=qr",
    },
  ], // 其他联系方式也可添加 { label: 'GitHub', url: 'https://github.com/你的用户名' }
  music: {
    tracks: [
      {
        id: "mr-broken",
        title: 'Mr."Broken Heart" (Instrumental)',
        artist: "Yuya Matsushita",
        src: "audio/mr-broken.mp3",
      },
      {
        id: "i-like-me-better",
        title: "I Like Me Better",
        artist: "LAUV",
        src: "audio/i-like-me-better.mp3",
      },
      {
        id: "wei-bai-cheng-shi",
        title: "微白城市",
        artist: "鹿晗",
        src: "audio/wei-bai-cheng-shi.mp3",
      },
    ],
  },
  defaultLocation: {
    name: "南京浦口",
    latitude: 32.10809,
    longitude: 118.70854,
  },
  websites: [
    { id: "profile", name: "个人主页", file: "profile.app", icon: "profile",
      color: "#edab87", description: "我的个人主页", url: "https://s1n1ster.pages.dev/" },
    {
      id: "fandazi",
      name: "饭搭子",
      file: "fandazi.app",
      icon: "food",
      color: "#e5bc7b",
      description: "我的饭搭子小站。\n一起吃饭，从这里出发。",
      url: "https://fandazi.s1n1ster.top",
    },
    {
      id: "mail",
      name: "邮件",
      file: "mail.app",
      icon: "mail",
      color: "#a6cbd4",
      description: "我的邮件小站。\n打开网站，查看完整内容。",
      url: "https://mail.s1n1ster.top",
    },
  ],
};
