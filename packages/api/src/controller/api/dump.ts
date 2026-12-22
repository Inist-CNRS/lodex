import mime from 'mime';
import moment from 'moment';
import { closeIfHeadersSent } from '../../services/streamHelper';
import { version } from '../../../../../package.json';

export default async (ctx: any) => {
    const { fields } = ctx.query;
    // no fields: every field
    const fieldsArray = Array.isArray(fields)
        ? fields
        : fields?.split(',') ?? [];
    const filename = `${ctx.tenant}_dataset_v${version}_${moment().format('YYYY-MM-DD-HHmmss')}.jsonl`;

    const stream = await ctx.dataset.dumpAsJsonLStream(fieldsArray);

    const mimetype = mime.lookup(filename);
    ctx.set('Content-disposition', `attachment; filename=${filename}`);
    ctx.set('Content-type', mimetype);
    // before ctx.body, so it runs before Koa's own listener: when no row is
    // sent yet, the headers are still unsent and Koa answers with a 500
    stream.on('error', () => closeIfHeadersSent(ctx));
    // Koa ends the response once the stream ends
    ctx.body = stream;
};
