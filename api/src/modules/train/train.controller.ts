import type { Request, Response } from "express"

 const getAllTrains = async (req:Request, res:Response) => {
    res.send({data: [11,12,34]})
}

export default {
    getAllTrains
}