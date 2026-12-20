import 'vite/modulepreload-polyfill';
import { defineFilePond } from 'filepond';
import { locale as englishLocale } from 'filepond/locales/en-gb.js';
import {
  appendEntryImageView,
  createFilePondEntryList
} from 'filepond/templates';

const russianLocale = {
  ...englishLocale,
  descriptionBrowseDrop: 'Перетащите изображения сюда или [выберите]',
  loading: 'Загрузка...',
  loadError: 'Ошибка загрузки',
  assistAbort: 'Отменить',
  cancel: 'Отменить'
};

const entryListTemplate = createFilePondEntryList();
appendEntryImageView(entryListTemplate, { justifyControls: 'end' });

defineFilePond({
  locale: russianLocale,
  EntryListView: {
    template: entryListTemplate,
    drag: true
  }
});
