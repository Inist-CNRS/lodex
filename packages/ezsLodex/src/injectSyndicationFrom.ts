import get from 'lodash/get.js';
import find from 'lodash/find.js';
import QuickLRU from 'quick-lru';
import mongoDatabase from './mongoDatabase.js';

/**
 * Inject title & description (syndicationà from field what conatsin the uri of one resource
 *
 * @example <caption>Output:</caption>
 *
 * [
 *   {
 {
 *       "id": "uri:/ZD44DSQ",
 *       "id-title": "Titre de la ressource uri:/ZD44DSQ",
 *       "id-description": "Description de la ressource uri:/ZD44DSQ",
 *       "value": 10
 *     }
 *   }
 * ]
 *
 * @export
 * @param {string} path Field path contains URI
 * @param {string} connectionStringURI MongoDB connection string
 * @param {string} [titleField] field to use as title instead of the search syndication's ('' for none)
 * @param {string} [summaryField] same for the description
 * @param {string} [detail1Field] same for the first detail
 * @param {string} [detail2Field] same for the second detail
 * @param {string} [subtitleField] same for the subtitle
 * @name LodexInjectSyndicationFrom
 */
export async function LodexInjectSyndicationFrom(
    this: any,
    data: any,
    feed: any,
) {
    if (this.isLast()) {
        return feed.close();
    }
    const connectionStringURI = this.getParam('connectionStringURI');
    const path = this.getParam('path', 'value');
    const key = Array.isArray(path) ? path.shift() : path;
    const uri = String(get(data, key, ''));

    if (!uri.startsWith('uid:') && !uri.startsWith('ark:')) {
        return feed.send(data);
    }

    if (!this.collection) {
        const db = await mongoDatabase(connectionStringURI);
        this.collection = db.collection('publishedDataset');

        const fields = await db
            .collection('field')
            .find()
            .sort({ position: 1, cover: 1 })
            .toArray();
        // A given field name (even empty, which displays nothing) replaces
        // the field of the search syndication.
        const fieldName = (param: string, overview: number) => {
            const name = this.getParam(param);
            return name !== undefined
                ? name
                : get(find(fields, { overview }), 'name');
        };
        this.titleFieldName = fieldName('titleField', 1);
        this.summaryFieldName = fieldName('summaryField', 2);
        this.detail1FieldName = fieldName('detail1Field', 3);
        this.detail2FieldName = fieldName('detail2Field', 4);
        this.subtitleFieldName = fieldName('subtitleField', 6);
        this.lru = new QuickLRU({ maxSize: 100 });
    }
    let title;
    let summary;
    let detail1;
    let detail2;
    let subtitle;
    if (this.lru.has(uri)) {
        [title, summary, detail1, detail2, subtitle] = this.lru.get(uri);
    } else {
        const docs = await this.collection.find({ uri }).toArray();
        // the last version, as filterVersions; nothing for an unpublished uri
        const versions = get(docs.pop(), 'versions', []);
        const doc = versions[versions.length - 1];
        title = get(doc, this.titleFieldName);
        summary = get(doc, this.summaryFieldName);
        detail1 = get(doc, this.detail1FieldName);
        detail2 = get(doc, this.detail2FieldName);
        subtitle = get(doc, this.subtitleFieldName);
        this.lru.set(uri, [title, summary, detail1, detail2, subtitle]);
    }

    data[`${key}_title`] = title;
    data[`${key}_summary`] = summary;
    data[`${key}_detail1`] = detail1;
    data[`${key}_detail2`] = detail2;
    data[`${key}_subtitle`] = subtitle;

    feed.send(data);
}

export default {
    injectSyndicationFrom: LodexInjectSyndicationFrom,
};
