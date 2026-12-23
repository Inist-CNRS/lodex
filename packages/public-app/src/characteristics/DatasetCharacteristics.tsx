import type { CSSProperties } from 'react';
import DatasetCharacteristicItem from './DatasetCharacteristicItem';
import { useRootFields } from './useRootFields';

const styles: Record<string, CSSProperties> = {
    container: {
        display: 'flex',
        flexFlow: 'row wrap',
        paddingBottom: '0rem',
    },
    item: {
        display: 'flex',
        flexDirection: 'column',
    },
};

const DatasetCharacteristicsView = ({ pageId }: { pageId?: string }) => {
    const fields = useRootFields(pageId);
    return (
        <div className="dataset-characteristics">
            <div style={styles.container}>
                {fields.map((characteristicField) => (
                    <DatasetCharacteristicItem
                        key={characteristicField.name}
                        characteristic={characteristicField}
                        style={styles.item}
                    />
                ))}
            </div>
        </div>
    );
};

export default DatasetCharacteristicsView;
