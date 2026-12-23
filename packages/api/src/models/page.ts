import type { Page } from '@lodex/common';
import { ObjectId, type Collection, type Db, type WithId } from 'mongodb';
import { castIdsFactory, getCreatedCollection } from './utils';

type PageData = Omit<Page, '_id'>;

export type PageCollection = Collection<PageData> & {
    findAll: () => Promise<WithId<PageData>[]>;
    findVisible: () => Promise<WithId<PageData>[]>;
    create: (data: PageData) => Promise<WithId<PageData>>;
    update: (id: string, data: PageData) => Promise<WithId<PageData> | null>;
    delete: (id: string) => Promise<boolean>;
    castIds: () => Promise<void>;
};

export default async (db: Db): Promise<PageCollection> => {
    const collection = await getCreatedCollection<PageData>(db, 'page');
    await collection.createIndex({ slug: 1 }, { unique: true });

    const repository = collection as PageCollection;

    repository.findAll = () => collection.find({}).sort({ name: 1 }).toArray();

    repository.findVisible = () =>
        collection.find({ visible: true }).sort({ name: 1 }).toArray();

    repository.create = async (data) => {
        const { insertedId } = await collection.insertOne({ ...data });
        return { ...data, _id: insertedId };
    };

    repository.update = async (id, data) => {
        if (!ObjectId.isValid(id)) {
            return null;
        }
        return collection.findOneAndUpdate(
            { _id: new ObjectId(id) },
            { $set: data },
            { returnDocument: 'after' },
        );
    };

    repository.delete = async (id) => {
        if (!ObjectId.isValid(id)) {
            return false;
        }
        const { deletedCount } = await collection.deleteOne({
            _id: new ObjectId(id),
        });
        return deletedCount > 0;
    };

    repository.castIds = castIdsFactory(collection);

    return repository;
};
