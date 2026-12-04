import React, { PureComponent } from 'react';
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts';

/** Page plein écran : le terminal fixe de l'overlay n'y est pas affiché. */
export default function DashboardPage() {

    const data = [{name: '01/05/2026', uv: 0, pv: 2300, amt: 2400}, {name: '01/06/2026', uv: 600, pv: 2400, amt: 2400}, {name: '01/07/2026', uv: 800, pv: 2400, amt: 2400}, {name: '01/08/2026', uv: 500, pv: 2400, amt: 2400}, {name: '01/09/2026', uv: 600, pv: 2400, amt: 2400}];

    const CustomizedAxisTick = (...args) => {
        const { x, y, stroke, payload } = args[0];
        return (
            <g transform={`translate(${x},${y})`}>
                <text x={0} y={0} dy={16} textAnchor="end" fill="#666" transform="rotate(-35)">
                {payload.value}
                </text>
            </g>
            );
        };

    return (
        <div className="page-fill" style={{ paddingTop: 32, paddingBottom: 24}}>

            <h1>Dashboard</h1>
            <p>Le graphique suivant représente un <b>super</b> graphique</p>

            <p>Voici une commande linux <code>ls -l</code></p>

            <LineChart width={600} height={300} data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <Line type="monotone" dataKey="uv" stroke="#8884d8" />
                <CartesianGrid stroke="#ccc" strokeDasharray="5 5" />
                <XAxis dataKey="name" tick={<CustomizedAxisTick />} />
                <YAxis />
                <Tooltip />
            </LineChart>

        </div>
    );
}