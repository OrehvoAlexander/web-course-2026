// Все переменные живут внутри обработчика DOMContentLoaded — глобальных переменных нет.
document.addEventListener('DOMContentLoaded', function () {
  const config = {
    apiUrl: 'https://jsonplaceholder.typicode.com/posts',
    perFetch: 10,          // N_PER_FETCH: размер одной порции
    maxPosts: 100,         // всего постов в API
    scrollThreshold: 200,  // px до конца страницы, при которых грузим следующую порцию
    debounceMs: 300
  };

  // ======================= MODEL =======================
  // Данные и работа с сервером. Ничего не знает про DOM.

  function createState() {
    return {
      posts: [],        // все загруженные посты
      query: '',        // текущая строка поиска (в нижнем регистре)
      isLoading: false,
      hasMore: true,
      errorMessage: ''
    };
  }

  // Запрос одной порции. Всегда возвращает объект { ok, posts | message }.
  async function fetchPostsPage(start, limit) {
    const url = `${config.apiUrl}?_start=${start}&_limit=${limit}`;
    try {
      const response = await fetch(url);
      if (!response.ok) {
        return {
          ok: false,
          message: `Сервер вернул ошибку (код ${response.status}). Попробуйте ещё раз.`
        };
      }
      const posts = await response.json();
      return { ok: true, posts };
    } catch (error) {
      return {
        ok: false,
        message: 'Не удалось загрузить посты. Проверьте подключение к интернету.'
      };
    }
  }

  function addPosts(state, newPosts) {
    state.posts.push(...newPosts);
    const isLastPage = newPosts.length < config.perFetch;
    const isLimitReached = state.posts.length >= config.maxPosts;
    state.hasMore = !(isLastPage || isLimitReached);
  }

  // Фильтрация на клиенте по уже загруженным данным.
  function getFilteredPosts(state) {
    if (state.query === '') return state.posts;
    return state.posts.filter((post) => post.title.toLowerCase().includes(state.query));
  }

  // ======================= VIEW =======================
  // Отрисовка на основе состояния. Логики загрузки здесь нет.

  const searchEl = document.querySelector('#search');
  const postsEl = document.querySelector('#posts');
  const emptyEl = document.querySelector('#empty');
  const loaderEl = document.querySelector('#loader');
  const errorEl = document.querySelector('#error');
  const errorTextEl = document.querySelector('#error-text');
  const retryBtn = document.querySelector('#retry');
  const endEl = document.querySelector('#end');

  function createCard(post) {
    const card = document.createElement('article');
    card.className = 'card';

    const title = document.createElement('h2');
    title.className = 'card-title';
    title.textContent = post.title;

    const body = document.createElement('p');
    body.className = 'card-body';
    body.textContent = post.body;

    const author = document.createElement('p');
    author.className = 'card-author';
    author.textContent = `Автор (userId): ${post.userId}`;

    card.append(title, body, author);
    return card;
  }

  function render(state) {
    const filtered = getFilteredPosts(state);

    postsEl.replaceChildren(...filtered.map(createCard));

    emptyEl.hidden = !(state.query !== '' && filtered.length === 0);
    loaderEl.hidden = !state.isLoading;
    errorEl.hidden = state.errorMessage === '';
    errorTextEl.textContent = state.errorMessage;
    endEl.hidden = state.hasMore || state.posts.length === 0;
  }

  // ===================== CONTROLLER =====================
  // События пользователя и последовательность загрузки.

  const state = createState();
  let debounceTimerId = 0;

  function isNearBottom() {
    const scrolled = window.innerHeight + window.scrollY;
    return scrolled >= document.documentElement.scrollHeight - config.scrollThreshold;
  }

  function canLoadMore() {
    // Пока активен поиск, новые порции не подгружаем — фильтруем только загруженное.
    return !state.isLoading && state.hasMore && state.errorMessage === '' && state.query === '';
  }

  async function loadNextPage() {
    if (!canLoadMore()) return;

    state.isLoading = true;
    render(state);

    const result = await fetchPostsPage(state.posts.length, config.perFetch);

    state.isLoading = false;
    if (result.ok) {
      addPosts(state, result.posts);
    } else {
      state.errorMessage = result.message;
    }
    render(state);

    loadIfNeeded();
  }

  // Если пользователь у конца страницы (или страница ещё не заполнена) — грузим дальше.
  function loadIfNeeded() {
    if (isNearBottom()) loadNextPage();
  }

  function handleSearchInput() {
    clearTimeout(debounceTimerId);
    debounceTimerId = setTimeout(function () {
      state.query = searchEl.value.trim().toLowerCase();
      render(state);
      loadIfNeeded();
    }, config.debounceMs);
  }

  function handleRetry() {
    state.errorMessage = '';
    loadNextPage();
  }

  window.addEventListener('scroll', loadIfNeeded);
  searchEl.addEventListener('input', handleSearchInput);
  retryBtn.addEventListener('click', handleRetry);

  loadNextPage(); // первая порция при загрузке страницы
});
