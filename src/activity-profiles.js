// Local visual scenarios only. Never dispatches a task or queries a model.
const profiles=[
 [/директор|director|оркестратор|orchestrator|руководитель/iu,['Изучает стратегию проекта','Анализирует приоритеты','Планирует развитие команды','Изучает управление проектами','Продумывает архитектуру процессов']],
 [/маркет|marketing|marketer|growth/iu,['Изучает рынок','Анализирует целевую аудиторию','Изучает тренды продвижения','Анализирует конкурентов','Продумывает воронку']],
 [/контент|content|копирайтер|copywriter/iu,['Ищет идеи для контента','Изучает тренды видео','Подбирает темы публикаций','Продумывает контент-план','Изучает форматы подачи']],
 [/дизайн|designer|design|ux\/ui|frontend|фронтенд/iu,['Изучает референсы','Подбирает UI-решения','Изучает анимационные приёмы','Прорабатывает визуальную концепцию','Анализирует интерфейсы']],
 [/аудит|audit|review|тестиров|\bqa\b/iu,['Изучает стандарты качества','Анализирует слабые места','Сверяет сценарии использования','Изучает методики проверки','Анализирует требования']],
 [/мониторинг|monitor|devops|инфраструктур|системн/iu,['Изучает системные метрики','Анализирует нагрузку','Изучает устойчивость сервисов','Просматривает схемы инфраструктуры','Изучает мониторинг']],
 [/разработ|developer|backend|инженер|engineer|автоматизац|automation|programmer|кодер/iu,['Анализирует код','Изучает интеграции API','Продумывает архитектуру workflow','Изучает паттерны разработки','Анализирует логику сценариев']]
];
const generic=['Изучает документацию','Анализирует материалы','Изучает новые инструменты','Обдумывает подходы','Систематизирует знания'];
export function isDirector(name){return /директор|director|оркестратор|orchestrator|руководитель/iu.test(String(name??''));}
export function studyTopics(name){return profiles.find(([pattern])=>pattern.test(String(name??'')))?.[1]??generic;}
export function studyTopic(name,random=Math.random,previous=''){const all=studyTopics(name),options=all.filter(x=>x!==previous);return options[Math.min(options.length-1,Math.max(0,Math.floor(random()*options.length)))];}
