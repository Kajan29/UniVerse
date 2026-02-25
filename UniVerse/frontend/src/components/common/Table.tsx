// TODO: Implement Table component
interface Column {
  key: string;
  label: string;
  render?: (value: any, row: any) => React.ReactNode;
}

interface TableProps {
  columns: Column[];
  data: any[];
  loading?: boolean;
}

function Table({ columns, data, loading }: TableProps) {
  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr style={{ background: '#f8f9fa' }}>
          {columns.map((col) => (
            <th key={col.key} style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>
              {col.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, index) => (
          <tr key={index} style={{ borderBottom: '1px solid #ddd' }}>
            {columns.map((col) => (
              <td key={col.key} style={{ padding: '12px' }}>
                {col.render ? col.render(row[col.key], row) : row[col.key]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default Table;
